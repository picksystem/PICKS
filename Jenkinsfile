// ============================================================================
// SerivceOps (PICKS) — CI/CD pipeline
// ----------------------------------------------------------------------------
// Backend-only pipeline. The frontend ships on Vercel via its Git
// integration (auto-rebuild on push), so it is deliberately NOT part of
// this pipeline.
//
// Stages:
//   Pre-build  — clean `npm ci` + Prisma client generate (deterministic base)
//   Test       — jest suite (gateways + libs) with coverage
//   Build      — verify the backend compiles (no emit — ships source via tsx)
//   Analysis   — prettier check, eslint, tsc --noEmit, npm audit
//   Deploy     — docker build (api), ship image to the server (registry push
//                or tar-over-ssh), then `docker compose up` in /opt/picks.
//                Prisma migrations run in the api container's entrypoint.
//
// Agent requirements
//   - Node 24, Docker (with BuildKit), on a node labelled `docker`
//   - Deploy target: Linux host with Docker + compose v2, reachable by SSH
//
// Jenkins-side prerequisites (set up once):
//   - Credentials:
//       DEPLOY_SSH_KEY    ssh private key for the deploy server (kind: private key)
//       REGISTRY_CREDS    username-password for the registry — ONLY if you set
//                         the DOCKER_REGISTRY env var; otherwise the image ships
//                         as a tarball over the same SSH connection (no registry
//                         account needed)
//   - Job/global environment vars:
//       DEPLOY_SSH_USER   deploy user on the target host (e.g. deploy)
//       DEPLOY_SSH_HOST   target host (e.g. serviceops.tech)
//       DOCKER_REGISTRY   optional, e.g. ghcr.io/picksystem
//                         empty = tarball transport (no registry needed)
//
// Plugins used (all standard): timestamps, disable-concurrent-builds,
// ssh-credentials/ssh-agents, credentials, cleanws (archiveArtifacts &
// buildDiscarder are core).
// ============================================================================

pipeline {
    agent {
        label 'docker'
    }

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logs(30))
        timeout(activity: 60)
    }

    environment {
        BUILD_TAG = "${(env.BRANCH_NAME ?: 'main').replaceAll('/', '-')}.${env.GIT_COMMIT[0..7]}.${env.BUILD_NUMBER}"

        // Optional registry (e.g. ghcr.io/picksystem). Empty => the image
        // travels to the server as a tarball over SSH.
        DOCKER_REGISTRY = "${DOCKER_REGISTRY}"

        DEPLOY_USER = "${DEPLOY_SSH_USER}"
        DEPLOY_HOST = "${DEPLOY_SSH_HOST}"
        SERVER_PATH = '/opt/picks'

        API_IMAGE = "${DOCKER_REGISTRY ? DOCKER_REGISTRY + '/' : ''}picks-api:${BUILD_TAG}"
    }

    parameters {
        booleanParam(name: 'DEPLOY', defaultValue: false,
                     description: 'Run the Deploy stage. Keep off for PRs / verification runs.')
        choice(name: 'DEPLOY_ENV', choices: ['staging', 'production'],
               description: 'Environment the Deploy stage targets. production requires manual approval.')
    }

    stages {

        // =====================================================================
        stage('Pre-build') {
            description = 'Clean install of locked deps + Prisma client generate + nx cache reset'
            steps {
                sh '''
                    set -eu
                    echo ">> Node: $(node -v)  npm: $(npm -v)"
                    # Deterministic install from the lockfile.
                    rm -rf node_modules
                    npm ci
                    # Backend imports generated @prisma/client types; safe offline.
                    npx prisma generate --config=gateways/prisma/prisma.config.ts
                    # Drop stale nx state so dependency tracking is fresh.
                    npx nx reset || true
                '''
            }
        }

        // =====================================================================
        stage('Test') {
            description = 'jest (gateways + libs) with coverage'
            steps {
                sh 'set -eu; npx jest --coverage --coverageDirectory=coverage'
            }
            post {
                always {
                    archiveArtifacts artifacts: 'coverage/**', allowEmptyArchive: true,
                        fingerprint: true, defaultExcludes: false
                }
            }
        }

        // =====================================================================
        stage('Build') {
            description = 'Backend build gate (typecheck, no emit) + prisma generate verify'
            steps {
                sh '''
                    set -eu
                    # No emit step: the image ships TS source and runs under tsx.
                    # A clean noEmit compile of gateways + libs is the build gate.
                    npx tsc -p tsconfig.app.json --noEmit
                    echo ">> tsconfig.app.json compiled clean"
                '''
            }
        }

        // =====================================================================
        stage('Analysis') {
            description = 'prettier check + eslint + tsc --noEmit + npm audit'
            steps {
                sh '''
                    set -eu
                    echo ">> Prettier (check)"
                    npm run format:check
                    echo ">> ESLint"
                    npm run lint
                    echo ">> TypeScript (noEmit)"
                    npm run type-check
                '''
                // Advisory: report high/critical vulnerabilities without
                // blocking the pipeline. Drop the `|| true` to enforce.
                sh 'npm audit --audit-level=high || echo ">> npm audit reported issues (non-blocking)"'
            }
        }

        // =====================================================================
        stage('Deploy') {
            description = 'docker build (api) -> ship to server -> compose up (migrations in entrypoint)'
            when {
                expression {
                    params.DEPLOY && currentBuild.currentResult == 'SUCCESS'
                }
            }
            steps {
                script {
                    if (params.DEPLOY_ENV == 'production') {
                        input message: "Deploy to PRODUCTION on ${env.DEPLOY_HOST}? Image: ${env.API_IMAGE}",
                              ok: 'Deploy', submitter: 'anyone'
                    }

                    sh '''
                        set -eu
                        [ -n "${DEPLOY_USER:-}" ] && [ -n "${DEPLOY_HOST:-}" ] ||
                            { echo "!! DEPLOY_SSH_USER / DEPLOY_SSH_HOST not configured — set them in Jenkins env vars"; exit 1; }
                    '''

                    echo ">> Building ${env.API_IMAGE}"
                    sh "docker build -f Dockerfile -t ${API_IMAGE} ."

                    sshagent(credentials: ['DEPLOY_SSH_KEY']) {
                        // 1. Ship the deploy assets to the server.
                        sh """
                            set -eu
                            ssh ${DEPLOY_USER}@${DEPLOY_HOST} "mkdir -p ${SERVER_PATH}"
                            scp docker/compose.deploy.yml docker/deploy.sh ${DEPLOY_USER}@${DEPLOY_HOST}:${SERVER_PATH}/
                        """

                        // 2a. Registry transport: push, tell the server to pull.
                        if (env.DOCKER_REGISTRY) {
                            withCredentials([usernamePassword(
                                    credentialsId: 'REGISTRY_CREDS',
                                    usernameVariable: 'REG_USER',
                                    passwordVariable: 'REG_PASS')]) {
                                sh """
                                    set -eu
                                    echo "\${REG_PASS}" | docker login \
                                        "${DOCKER_REGISTRY}" --username "\${REG_USER}" --password-stdin
                                    docker push "${API_IMAGE}"
                                """
                            }
                            sh """
                                set -eu
                                ssh ${DEPLOY_USER}@${DEPLOY_HOST} "
                                    API_IMAGE=${API_IMAGE} \\
                                    cd ${SERVER_PATH} && ./deploy.sh
                                "
                            """
                        }
                        // 2b. No registry: bundle the image as a tarball.
                        else {
                            sh 'set -eu; docker save "${API_IMAGE}" -o /tmp/picks-images.tar'
                            sh 'scp /tmp/picks-images.tar ${DEPLOY_USER}@${DEPLOY_HOST}:${SERVER_PATH}/picks-images.tar'
                            sh """
                                set -eu
                                ssh ${DEPLOY_USER}@${DEPLOY_HOST} "
                                    API_IMAGE=${API_IMAGE} \\
                                    cd ${SERVER_PATH} && docker load -i picks-images.tar && ./deploy.sh
                                "
                            """
                        }
                    }

                    echo ">> Deploy complete: ${DEPLOY_HOST} / ${SERVER_PATH} (env: ${params.DEPLOY_ENV}, tag: ${BUILD_TAG})"
                }
            }
        }
    }

    post {
        success {
            echo "✅ ${env.BRANCH_NAME} @ ${env.GIT_COMMIT[0..7]}${params.DEPLOY ? ' — deployed to ' + params.DEPLOY_ENV : ''}"
        }
        failure {
            echo "❌ Pipeline failed — coverage & artifacts retained for inspection."
        }
        always {
            cleanWs(deleteDirs: false, disableDeferredWipeout: false)
        }
    }
}
