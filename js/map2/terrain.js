// Orthographic heightfield, rasterised north to south. Nearer facets overwrite
// farther ones. The inverse walks the same facets in reverse, including folds.
export const left = -2048, top = -2560, width = 4608, depth = 5120;
const step = 8, cols = width / step + 1, rows = depth / step + 1;
const slope = 1 / Math.tan(50 * Math.PI / 180);
const clamp = t => Math.min(1, Math.max(0,t));
export const sea = '#3a9bbb';

export function* terrain(world, stats) {
    const raw = new Float32Array(rows*cols), lift = new Float32Array(raw.length);
    for (let j=0; j<rows; j++) {
        for (let i=0; i<cols; i++) raw[j*cols+i] = world.heightAt(left+i*step,top+j*step);
        yield;
    }
    // Smooth road cuts for relief, keeping beach and water classifications intact.
    const temp = raw.slice();
    for (let n=0; n<3; n++) {
        for (let j=1; j<rows-1; j++) for (let k=j*cols+1; k<(j+1)*cols-1; k++)
            lift[k]=(temp[k-1]+temp[k]*2+temp[k+1])/4;
        for (let k=cols; k<raw.length-cols; k++)
            temp[k]=(lift[k-cols]+lift[k]*2+lift[k+cols])/4;
        yield;
    }
    for (let k=0; k<raw.length; k++) lift[k]=3*Math.pow(Math.max(0,temp[k]),.82);
    function sample(a,u,v) {
        const i=u|0, j=v|0, f=u-i, k=j*cols+i;
        return (1-v+j)*(a[k]+f*(a[k+1]-a[k]))+(v-j)*(a[k+cols]+f*(a[k+cols+1]-a[k+cols]));
    }
    function project(x,z) {
        const u=(x-left)/step, v=(z-top)/step;
        return u<0 || v<0 || u>=cols-1 || v>=rows-1 ? z : z-slope*sample(lift,u,v);
    }
    function ground(x,y) {
        let b=top+depth;
        for (let z=b-step; z>=top; z-=step) {
            const a=project(x,z);
            if (a<=y && y<=b) return z+step*(y-a)/(b-a || 1);
            b=a;
        }
        return y;
    }
    const make = (w,h) => Object.assign(document.createElement('canvas'),{width:w,height:h});
    const flat=make(cols-1,rows-1), relief=make(2*flat.width,2*flat.height);
    const im=new ImageData(relief.width,relief.height), base=new ImageData(flat.width,flat.height);
    const rgba=(r,g,b)=>0xff000000 | (Math.min(255,b)<<16) | (Math.min(255,g)<<8) | Math.min(255,r);
    const pixels=new Uint32Array(im.data.buffer), plain=new Uint32Array(base.data.buffer);
    pixels.fill(rgba(58,155,187));
    function colour(h,f) {
        if(h<=0) return h>-1.5 ? rgba(92,178,198) : h>-4 ? rgba(72,166,190) : rgba(58,155,187);
        if(h<1.4) return rgba(217,207,166);
        const a=clamp((h-6)/30), b=clamp((h-60)/70), c=clamp((h-140)/100);
        return rgba((134-18*a+16*b+46*c)*f,(168-14*a+9*b+29*c)*f,(151-15*a+6*b+34*c)*f);
    }
    let seed=5;
    for(let i=0;i<relief.width;i++) {
        const u=i/2, x=left+i*4;
        let previous=0;
        for(let j=0;j<relief.height;j++) {
            const v=j/2,y=sample(lift,u,v),h=sample(raw,u,v),z=top+j*4;
            if(!(i%2 || j%2)) plain[j/2*flat.width+i/2]=colour(h,1);
            const end=Math.round(j-y*slope/4);
            let f=1;
            if(y>1 && i>4 && j>4 && i<relief.width-5 && j<relief.height-5) {
                const dx=(sample(lift,u+1.75,v)-sample(lift,u-1.75,v))/28;
                const dz=(sample(lift,u,v+1.75)-sample(lift,u,v-1.75))/28;
                const lum=(dx*.55+.66+dz*.5)/Math.hypot(dx,1,dz);
                f=Math.sqrt(Math.max(.62,Math.min(1.45,1+(lum-.66)*1.45)));
                if(y>14) f*=1-.2*clamp(1-Math.abs(y%22-11)/Math.max(.1,5*Math.hypot(dx,dz)));
            }
            const col=colour(h,f);
            for(let k=previous;k<=end;k++) pixels[k*relief.width+i]=col;
            previous=end+1;
        }
        yield;
    }
    flat.getContext('2d',{willReadFrequently:true}).putImageData(base,0,0);
    const paint=relief.getContext('2d'), rnd=()=>(seed=seed*16807%2147483647)/2147483647;
    paint.putImageData(im,0,0);
    // Woods: clumps of round tree dots, 3 to 6.5 m, lying on the relief.
    for(let n=0;n<45000;n++) {
        const x=left+rnd()*width, z=top+rnd()*depth, h=sample(raw,(x-left)/step,(z-top)/step);
        if(h<9 || h>170 || Math.sin(x*.021)+Math.sin(z*.017)+Math.sin((x+z)*.009)<.5+rnd()*1.3) continue;
        paint.fillStyle=rnd()<.5?'rgba(74,118,98,.75)':'rgba(92,136,110,.7)';
        paint.beginPath(); paint.arc((x-left)/4,(project(x,z)-top)/4,(3+rnd()*3.5)/4,0,7); paint.fill();
    }
    stats.terrainBytes=lift.byteLength+pixels.byteLength+plain.byteLength;
    return {flat,relief,project,ground};
}
