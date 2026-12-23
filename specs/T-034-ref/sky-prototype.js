window.protoSky = (hour) => {
 const v=__VH,{THREE:T,scene,renderer,STATE,sunLight}=v;
 const C=h=>new T.Color(h), K=[ // t, zenith, mid, horizon, glow, sun, sunI, hemiSky, hemiGround, hemiI, exposure, fog, stars, elev, cloud
 [0,  0x0b1636,0x142650,0x2b4270,0x2b4270,0x9db8ff,.75,0x7f9ce0,0x2a3350,1.0,.95,.0009,1,  40,0x33466e],
 [4.8,0x0e1a3e,0x1c2f5c,0x3a4d78,0x5a5478,0x9db8ff,.7, 0x7f9ce0,0x2a3350,1.0,.95,.0009,.8, 20,0x3b4b72],
 [5.8,0x2b4478,0x7d7fa6,0xf0a98c,0xffb27a,0xffb38a,1.0,0xa9a5cc,0x4a4658,1.0,.92,.001,.15, 1,0xd99aa0],
 [7,  0x4a86c4,0x9cc0dc,0xf6d3b0,0xffd9a0,0xffd2a0,1.9,0xc9d6ea,0x5d6058,.95,.9,.0009,0, 10,0xffe6d2],
 [9.5,0x3078c8,0x74aede,0xc6def0,0xe8efe8,0xfff0d8,2.4,0xcfe2f6,0x66705c,.9,.86,.0007,0, 38,0xffffff],
 [13, 0x2468c0,0x62a4e0,0xb8d8f0,0xdcecf4,0xfff8ec,2.5,0xcfe4fa,0x68725e,.9,.85,.0007,0, 62,0xffffff],
 [16.5,0x2c6cbc,0x78acdc,0xd4deE4,0xf6e8cc,0xffedcc,2.4,0xd2e0f2,0x6c6c58,.9,.86,.0007,0, 30,0xfffaf0],
 [18, 0x3c68a8,0x94a8c8,0xf4c896,0xffc07a,0xffc890,2.0,0xc8c8e0,0x665c56,.9,.88,.0008,0, 10,0xffd8b8],
 [19, 0x34487e,0xa0789a,0xf49a68,0xff9a50,0xff9a60,1.3,0xb09cc4,0x504858,.95,.92,.0009,.1, 1.5,0xf09a88],
 [19.9,0x182a5a,0x4a4c86,0xa87a94,0xc88080,0x9db8ff,.6,0x8c94cc,0x383c58,1.0,.95,.0009,.5, 15,0x6a5c88],
 [21, 0x0b1636,0x142650,0x2b4270,0x2b4270,0x9db8ff,.75,0x7f9ce0,0x2a3350,1.0,.95,.0009,1, 35,0x33466e],
 [24, 0x0b1636,0x142650,0x2b4270,0x2b4270,0x9db8ff,.75,0x7f9ce0,0x2a3350,1.0,.95,.0009,1, 40,0x33466e]];
 let i=0;while(K[i+1][0]<hour)i++;const a=K[i],b=K[i+1],t=(hour-a[0])/(b[0]-a[0]),n=k=>a[k]+(b[k]-a[k])*t,c=k=>C(a[k]).lerp(C(b[k]),t);
 const G=1.35, night=hour<5.3||hour>19.5; if(!window._d){scene.traverse(o=>{if(o.material?.uniforms?.rayleigh)window._old=o;if(o.isHemisphereLight)window._h=o});
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:true,fog:false,uniforms:{z:{value:C(0)},m:{value:C(0)},h:{value:C(0)},g:{value:C(0)},cl:{value:C(0)},sd:{value:new T.Vector3()},st:{value:0},moon:{value:0}},
 vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:`varying vec3 d;uniform vec3 z,m,h,g,cl,sd;uniform float st,moon;
 float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
 float F(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*N(p);p=p*2.03+7.;a*=.5;}return s;}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 col=mix(h,m,smoothstep(0.,.22,y));col=mix(col,z,smoothstep(.15,.75,y));
 float s=max(dot(v,sd),0.);float az=pow(max(dot(normalize(vec2(v.x,v.z)),normalize(vec2(sd.x,sd.z))),0.),3.);
 col=mix(col,g,(1.-moon)*az*exp(-y*7.)*.75);col+=g*(1.-moon)*(.35*pow(s,60.)+.12*pow(s,8.));
 vec2 q=v.xz/(y+.12);float c=smoothstep(.52,.78,F(q*1.1+3.))*smoothstep(.02,.16,y);float lit=.82+.25*smoothstep(.3,.8,F(q*1.1+3.+sd.xz*.12));col=mix(col,cl*lit*1.25,c*.7*(1.-.35*moon));
 vec2 sp=vec2(atan(v.z,v.x)*90.,asin(v.y)*90.);vec2 id=floor(sp);float r=H(id);vec2 o=fract(sp)-.5;col+=st*step(.985,r)*smoothstep(.22,.0,length(o))*(1.-c)*smoothstep(.03,.2,y)*vec3(.9,.95,1.)*1.1;
 float D=mix(.9994,.9991,moon);col=mix(col,mix(g*1.5+.6,vec3(1.1,1.15,1.25),moon),smoothstep(D,D+.0002,s));gl_FragColor=vec4(col,1.);}`});
 window._d=new T.Mesh(new T.SphereGeometry(10,32,16),m);_d.frustumCulled=false;_d.renderOrder=-10;scene.add(_d);
 const es=new T.Scene();window._es=es;window._e=_d.clone();es.add(_e);window._pm=new T.PMREMGenerator(renderer);}
 _old.visible=false;const u=_d.material.uniforms,S=(k,j)=>u[k].value.copy(c(j)).multiplyScalar(G);S('z',1);S('m',2);S('h',3);S('g',4);S('cl',14);u.st.value=n(12);u.moon.value=night?1:0;
 const s0=v.skyAtHour(hour),el=n(13)*Math.PI/180,az=(night?(200)*Math.PI/180:s0.azimuth*Math.PI/180);u.sd.value.setFromSphericalCoords(1,Math.PI/2-el,az);
 sunLight.color.copy(c(5));sunLight.intensity=n(6);const sp=u.sd.value.clone().multiplyScalar(220);sunLight.position.copy(sunLight.target.position).add(sp);
 _h.color.copy(c(7));_h.groundColor.copy(c(8));_h.intensity=n(9);renderer.toneMappingExposure=n(10);scene.fog.color.copy(c(3)).multiplyScalar(G*.96);scene.fog.density=n(11);
 window._rt?.dispose();window._rt=_pm.fromScene(_es,.04);scene.environment=_rt.texture;
};
