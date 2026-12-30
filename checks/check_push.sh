#!/bin/sh
# What GitHub runs before it publishes the courses (.github/workflows/pages.yml), run before a push leaves this machine.
# It checks the commit being pushed, in a clean temporary copy, so uncommitted files and old built pages cannot hide a
# problem. Like the workflow, it reads the site's frame and the map's places from the live site, so it needs the network.
# Install it once as the pre-push hook:
#   ln -s ../../checks/check_push.sh .git/hooks/pre-push
# Run it by hand with `sh checks/check_push.sh`, which checks the last commit; skip it once with `git push --no-verify`.
set -e
cd "$(git rev-parse --show-toplevel)"

# As a hook, git lists what is pushed on stdin: <local ref> <local commit> <remote ref> <remote commit>.
# Only main is published. By hand (no remote name in $1), check the last commit.
if [ -n "$1" ]; then
    commit=
    while read -r _ local remote _; do
        case $remote in refs/heads/main) commit=$local ;; esac
    done
    case $commit in *[!0]*) ;; *) exit 0 ;; esac  # main is not pushed, or is being deleted
else
    commit=$(git rev-parse HEAD)
fi

# A commit whose files already passed is not checked again when a push is retried.
stamp="$(git rev-parse --absolute-git-dir)/check_push.passed"
tree=$(git rev-parse "$commit^{tree}")
if [ "$(cat "$stamp" 2>/dev/null)" = "$tree" ]; then
    echo "Already checked: these files passed every check."
    exit 0
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
trap 'exit 1' HUP INT TERM
mkdir "$work/education"
git archive -o "$work/commit.tar" "$commit"
tar -xf "$work/commit.tar" -C "$work/education"

QRC_SITE=${QRC_SITE:-$(cd .. && pwd)/quantumresearchcenter}
QRC_SHELL=https://quantumresearch.center/assets/shell.json
QRC_PLACES=https://quantumresearch.center/map/data/places.json
export QRC_SITE QRC_SHELL QRC_PLACES
cd "$work/education"

failed() {
    echo "FAILED: $1"
    tail -n 40 "$2"
    echo "Nothing was pushed. Fix this, commit, and push again."
    exit 1
}

echo "Checking the courses before the push (under a minute)"
python3 build_all.py --publish _site >"$work/build.log" 2>&1 || failed "Build the courses" "$work/build.log"
echo "Build the courses ... ok"

python3 checks/check_courses.py >"$work/check.log" 2>&1 &
check=$!
python3 -m unittest discover -s tests >"$work/tests.log" 2>&1 &
tests=$!
check_ok=1 tests_ok=1
wait $check || check_ok=0
wait $tests || tests_ok=0
cat_failures() { [ $check_ok = 1 ] || cat "$work/check.log"; [ $tests_ok = 1 ] || cat "$work/tests.log"; }
if [ $check_ok = 0 ] || [ $tests_ok = 0 ]; then
    cat_failures >"$work/failures.log"
    failed "Course check and tests" "$work/failures.log"
fi
echo "Course check and tests ... ok"

echo "$tree" >"$stamp"
