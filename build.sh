#!/usr/bin/env bash
#
# SAVE root build script.
#
# Usage:
#   ./build.sh android [debug|release]           Local APK via Gradle (default: debug)
#   ./build.sh web                               Static web bundle via Expo (dist/)
#   ./build.sh eas [android|ios|all] [profile]   LOCAL EAS build (default: android preview)
#   ./build.sh help                              Show this help
#
# Also wired into npm:
#   npm run build -- android release
#   npm run build:android | build:web | build:eas
#
# EAS builds run LOCALLY (eas build --local): compilation happens on this machine,
# not on Expo's cloud builders. The 'android' Gradle path is the fully-offline option.
#
# Environment overrides (no secrets are hardcoded here):
#   ANDROID_HOME / ANDROID_SDK_ROOT   Android SDK location
#   JAVA_HOME                         JDK for Gradle (17+)

set -euo pipefail

cd "$(dirname "$0")"

log()  { printf '\033[1;34m==>\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[warn]\033[0m %s\n' "$*" >&2; }
die()  { printf '\033[1;31m[error]\033[0m %s\n' "$*" >&2; exit 1; }

help() {
  sed -n '2,21p' "$0" | sed 's/^# \{0,1\}//'
}

check_node() {
  command -v node >/dev/null 2>&1 || die "node is not installed (need 22.13+; see .nvmrc)."
  local major
  major="$(node -p 'process.versions.node.split(".")[0]')"
  if [ "$major" -lt 22 ]; then
    warn "node $major detected; SAVE expects 22.13+ (.nvmrc). Continuing anyway."
  fi
  [ -d node_modules ] || die "node_modules missing. Run 'npm ci' first."
}

# Resolve the Android SDK without hardcoding a machine-specific path, and verify Java.
ensure_android_sdk() {
  local sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
  if [ -z "$sdk" ] && [ -d "$HOME/Downloads/Android/Sdk" ]; then
    sdk="$HOME/Downloads/Android/Sdk"
  fi
  [ -n "$sdk" ] && [ -d "$sdk" ] || die "Android SDK not found. Set ANDROID_HOME (or ANDROID_SDK_ROOT)."
  export ANDROID_HOME="$sdk" ANDROID_SDK_ROOT="$sdk"
  log "Using Android SDK: $sdk"
  command -v java >/dev/null 2>&1 || die "java not found. Install a JDK 17+ or set JAVA_HOME."
}

build_android() {
  local variant="${1:-debug}"
  case "$variant" in
    debug|release) ;;
    *) die "Unknown android variant '$variant' (use debug or release)." ;;
  esac
  check_node
  ensure_android_sdk
  export NODE_ENV="$([ "$variant" = "release" ] && echo production || echo development)"

  local task="assembleDebug"
  local use_release_keystore=0
  if [ "$variant" = "release" ]; then
    task="assembleRelease"
    # Convenience: load the gitignored keystore.env if present and not already set.
    if [ -f keystore.env ] && [ -z "${SAVE_KEYSTORE_FILE:-}" ]; then
      set -a; . ./keystore.env; set +a
      log "Loaded release signing config from keystore.env"
    fi
    if [ -n "${SAVE_KEYSTORE_FILE:-}" ] && [ -n "${SAVE_KEYSTORE_PASSWORD:-}" ] && [ -n "${SAVE_KEY_ALIAS:-}" ] && [ -n "${SAVE_KEY_PASSWORD:-}" ]; then
      use_release_keystore=1
      log "Release signing enabled: keystore=$SAVE_KEYSTORE_FILE alias=$SAVE_KEY_ALIAS (passwords hidden)."
    else
      warn "Release APK will be DEBUG-SIGNED (no SAVE_KEYSTORE_* env set)."
      warn "For store distribution set SAVE_KEYSTORE_FILE, SAVE_KEYSTORE_PASSWORD, SAVE_KEY_ALIAS, SAVE_KEY_PASSWORD."
      warn "Never commit keystore files or passwords; keep them outside the repo."
    fi
  fi

  log "Building Android $variant (./gradlew $task)…"
  (
    cd android
    if [ "$use_release_keystore" = "1" ]; then
      # Gradle reads ORG_GRADLE_PROJECT_* as project properties; keeps secrets
      # out of the command line (visible via ps) and out of the repo.
      export ORG_GRADLE_PROJECT_SAVE_KEYSTORE_FILE="$SAVE_KEYSTORE_FILE"
      export ORG_GRADLE_PROJECT_SAVE_KEYSTORE_PASSWORD="$SAVE_KEYSTORE_PASSWORD"
      export ORG_GRADLE_PROJECT_SAVE_KEY_ALIAS="$SAVE_KEY_ALIAS"
      export ORG_GRADLE_PROJECT_SAVE_KEY_PASSWORD="$SAVE_KEY_PASSWORD"
    fi
    ./gradlew "$task"
  )

  local out="android/app/build/outputs/apk/$variant"
  log "Done. APK output: $out"
  ls -1 "$out"/*.apk 2>/dev/null || warn "No APK found under $out (check Gradle output above)."
}

build_web() {
  check_node
  export NODE_ENV=production
  log "Exporting static web bundle (npx expo export --platform web)…"
  npx expo export --platform web
  log "Done. Web output: dist/"
}

build_eas() {
  local platform="${1:-android}"
  local profile="${2:-preview}"
  case "$platform" in
    android|ios|all) ;;
    *) die "Unknown EAS platform '$platform' (use android, ios, or all)." ;;
  esac
  check_node
  command -v npx >/dev/null 2>&1 || die "npx not found."
  export NODE_ENV=production

  if [ "$platform" = "android" ] || [ "$platform" = "all" ]; then
    ensure_android_sdk
  fi
  if [ "$platform" = "ios" ] || [ "$platform" = "all" ]; then
    [ "$(uname)" = "Darwin" ] || die "iOS builds require macOS with Xcode."
  fi

  log "LOCAL EAS build: platform=$platform profile=$profile (eas build --local)"
  log "Compilation runs on this machine; artifacts are written to the project root."
  npx --yes eas-cli build --local --platform "$platform" --profile "$profile"
}

cmd="${1:-help}"
[ $# -gt 0 ] && shift || true

case "$cmd" in
  android) build_android "$@" ;;
  web)     build_web "$@" ;;
  eas)     build_eas "$@" ;;
  help|-h|--help) help ;;
  *) die "Unknown command '$cmd'. Run './build.sh help'." ;;
esac
