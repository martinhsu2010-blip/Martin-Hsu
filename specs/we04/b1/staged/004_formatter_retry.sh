cd /workspace/scratch/5417fcaf09cf/we04b1_d
exec > >(tee 004_formatter_retry.log) 2>&1
set -x
python3 -m pip install --disable-pip-version-check --timeout 15 --retries 0 black==24.10.0
install_exit=$?
if [ "$install_exit" -ne 0 ]
then
    exit "$install_exit"
fi
python3 -m black --version
