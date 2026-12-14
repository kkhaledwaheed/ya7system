    #!/bin/bash


DURATION=10000

CORES=$(nproc)

echo "start.....!"

for ((i=1; i<=CORES; i++)); do
    timeout $DURATION bash -c 'while true; do :; done' &
done

wait

echo "finsh"