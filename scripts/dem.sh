#!/bin/sh
set -eu
mkdir -p cache
if [ ! -s cache/nyc-dem.tif ]; then
 curl --fail --retry 4 --location --silent --show-error --continue-at - 'https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/dem/NYC_topobathy_BE_DEM_2017_9307/be_NYC_020.tif' -o cache/nyc-dem.partial
 test "$(wc -c < cache/nyc-dem.partial)" -eq 1049672021
 mv cache/nyc-dem.partial cache/nyc-dem.tif
fi
