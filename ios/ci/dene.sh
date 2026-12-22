#!/bin/bash
# Uygulamayı simülatörde örnek arşivle açar, ekran görüntülerini ci-shots dalına koyar.
set -x
cd "$(dirname "$0")/.."
xcodebuild -project GonulPlak.xcodeproj -target GonulPlak -configuration Debug -sdk iphonesimulator -arch arm64 SYMROOT="$PWD/simbuild" CODE_SIGNING_ALLOWED=NO build 2>&1 | grep -E "error|BUILD" | head -30
APP=simbuild/Debug-iphonesimulator/GonulPlak.app
OUT=/tmp/shots; rm -rf $OUT; mkdir -p $OUT /tmp/www; cp -R .. /tmp/www/app 2>/dev/null
python3 ci/ornek.py /tmp/www/app
(cd /tmp/www/app && python3 -m http.server 8123 >/tmp/http.log 2>&1 &)
DEV=$(xcrun simctl list devices available | grep -E "iPhone 17 \(" | tail -1 | grep -oE "[0-9A-F-]{36}"); [ -z "$DEV" ] && DEV=$(xcrun simctl list devices available | grep iPhone | tail -1 | grep -oE "[0-9A-F-]{36}")
xcrun simctl boot $DEV; xcrun simctl bootstatus $DEV -b; xcrun simctl install $DEV $APP
export SIMCTL_CHILD_GP_HOME=http://localhost:8123/index.html
shot() { n=$1; w=$2; shift 2; xcrun simctl terminate $DEV com.erenguler.gonulplak; (xcrun simctl launch --console-pty $DEV com.erenguler.gonulplak "$@" > $OUT/$n.log 2>&1 &) ; sleep $w; xcrun simctl io $DEV screenshot $OUT/$n.png; }
SIMCTL_CHILD_GP_SEED=$PWD/ci/ekle.js shot 1-arsiv 45
export SIMCTL_CHILD_GP_SEED=$PWD/ci/cal.js
sed 's#//PLAYER#nui("player",1);#' ci/cal.js > /tmp/cal2.js; export SIMCTL_CHILD_GP_SEED=/tmp/cal2.js
shot 2-player 20; shot 3-yakin 20 -dalgaYakin 8; shot 4-ses 20 -ses; shot 5-kapak 24 -calmaEkrani kapak
cp ~/Library/Logs/DiagnosticReports/GonulPlak* $OUT/ 2>/dev/null
cd $OUT && git init -q && git checkout -qb ci-shots && git add -A && git -c user.name=ci -c user.email=ci@x commit -qm shots && git push -qf "https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git" ci-shots
