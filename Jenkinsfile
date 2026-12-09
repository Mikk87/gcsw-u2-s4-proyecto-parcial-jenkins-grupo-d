/**
 * Pipeline Declarativo CI/CD — Proyecto del Primer Parcial (U2-S4)
 * Universidad de Guayaquil — Gestión de la Configuración del Software — Grupo D
 *
 * Etapas automatizadas:
 *   1. Checkout & Información: obtiene el código desde GitHub y captura metadatos del commit.
 *   2. Build: instala dependencias, valida sintaxis/artefactos y construye la imagen Docker.
 *   3. Test: ejecuta pruebas unitarias e integración con Jest y publica reporte JUnit.
 *   4. Deploy: despliega el contenedor en el entorno de prueba (puerto 3000) y ejecuta Smoke Test.
 *   Post: envía notificaciones HTML automáticas por SMTP (Mailpit / Email) con el estado final.
 */

pipeline {
    agent any

    triggers {
        // Permite disparo automático al recibir eventos push desde GitHub Webhooks
        githubPush()
    }

    options {
        timestamps()
        buildDiscarder(logRotator(numToKeepStr: '15'))
        disableConcurrentBuilds()
    }

    environment {
        APP_NAME        = 'gcsw-grupo-d-app'
        CONTAINER_NAME  = 'gcsw-grupo-d-prod'
        APP_PORT        = '3000'
        DEPLOY_HOST     = 'host.docker.internal'
        NOTIFY_EMAIL    = 'mikkail43056@gmail.com'
    }

    stages {
        stage('Checkout & Información') {
            steps {
                script {
                    env.SHORT_COMMIT = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
                    env.COMMIT_MSG   = sh(script: 'git log -1 --pretty=%s', returnStdout: true).trim()
                    env.COMMIT_AUTHOR = sh(script: 'git log -1 --pretty=%an', returnStdout: true).trim()
                    env.APP_VERSION  = sh(script: "node -p \"require('./package.json').version\"", returnStdout: true).trim()
                    env.DEPLOY_TIME  = sh(script: 'date -u +"%Y-%m-%dT%H:%M:%SZ"', returnStdout: true).trim()
                }
                echo "========================================================"
                echo " Proyecto : ${env.APP_NAME} v${env.APP_VERSION}"
                echo " Build #  : ${env.BUILD_NUMBER}"
                echo " Commit   : ${env.SHORT_COMMIT} — ${env.COMMIT_MSG} (${env.COMMIT_AUTHOR})"
                echo "========================================================"
            }
        }

        stage('Build') {
            steps {
                echo '>>> [BUILD] Instalando dependencias con npm ci...'
                sh 'npm ci'

                echo '>>> [BUILD] Ejecutando verificación de sintaxis y empaquetado...'
                sh 'npm run build'

                echo '>>> [BUILD] Construyendo imagen Docker con metadatos del build...'
                sh """
                    docker build \
                      --build-arg APP_VERSION=${env.APP_VERSION} \
                      --build-arg BUILD_NUMBER=${env.BUILD_NUMBER} \
                      --build-arg GIT_COMMIT=${env.SHORT_COMMIT} \
                      --build-arg DEPLOY_TIME=${env.DEPLOY_TIME} \
                      -t ${env.APP_NAME}:${env.BUILD_NUMBER} \
                      -t ${env.APP_NAME}:latest \
                      .
                """
            }
        }

        stage('Test') {
            steps {
                echo '>>> [TEST] Ejecutando pruebas unitarias e integración (Jest + Supertest)...'
                sh 'npm run test:ci'
            }
            post {
                always {
                    // Publica resultados JUnit en la interfaz gráfica de Jenkins
                    junit allowEmptyResults: false, testResults: 'reports/junit.xml'
                }
            }
        }

        stage('Deploy') {
            steps {
                echo '>>> [DEPLOY] Reemplazando contenedor en entorno de prueba...'
                sh """
                    docker rm -f ${env.CONTAINER_NAME} || true
                    docker run -d \
                      --name ${env.CONTAINER_NAME} \
                      --restart unless-stopped \
                      -p ${env.APP_PORT}:3000 \
                      ${env.APP_NAME}:${env.BUILD_NUMBER}
                """

                echo '>>> [DEPLOY] Ejecutando Smoke Test contra /health...'
                sh """
                    sleep 3
                    curl -fsS http://${env.DEPLOY_HOST}:${env.APP_PORT}/health
                    echo ""
                    echo ">>> [DEPLOY] Servicio desplegado y saludable en http://localhost:${env.APP_PORT}"
                """
            }
        }
    }

    post {
        success {
            echo '>>> [NOTIFY] Pipeline exitoso. Enviando notificación de correo...'
            emailext(
                to: "${env.NOTIFY_EMAIL}",
                subject: "✅ [CI/CD EXITOSO] ${env.JOB_NAME} #${env.BUILD_NUMBER} (v${env.APP_VERSION} - ${env.SHORT_COMMIT})",
                mimeType: 'text/html',
                body: """
                    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:620px;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;">
                      <div style="background:#003865;color:#ffffff;padding:16px 20px;">
                        <h2 style="margin:0;font-size:18px;">✅ Pipeline CI/CD Ejecutado Exitosamente</h2>
                        <p style="margin:4px 0 0 0;font-size:13px;color:#dbeafe;">Universidad de Guayaquil · Gestión de la Configuración del Software · Grupo D</p>
                      </div>
                      <div style="padding:18px 20px;color:#1e293b;font-size:14px;">
                        <p>El pipeline automatizado completó correctamente las etapas <strong>Build</strong>, <strong>Test</strong> y <strong>Deploy</strong>.</p>
                        <table style="width:100%;border-collapse:collapse;margin:12px 0;font-size:13px;">
                          <tr><td style="padding:6px;border:1px solid #e2e8f0;"><strong>Job</strong></td><td style="padding:6px;border:1px solid #e2e8f0;">${env.JOB_NAME}</td></tr>
                          <tr><td style="padding:6px;border:1px solid #e2e8f0;"><strong>Build #</strong></td><td style="padding:6px;border:1px solid #e2e8f0;">#${env.BUILD_NUMBER}</td></tr>
                          <tr><td style="padding:6px;border:1px solid #e2e8f0;"><strong>Versión</strong></td><td style="padding:6px;border:1px solid #e2e8f0;">v${env.APP_VERSION}</td></tr>
                          <tr><td style="padding:6px;border:1px solid #e2e8f0;"><strong>Commit</strong></td><td style="padding:6px;border:1px solid #e2e8f0;"><code>${env.SHORT_COMMIT}</code> — ${env.COMMIT_MSG}</td></tr>
                          <tr><td style="padding:6px;border:1px solid #e2e8f0;"><strong>Autor</strong></td><td style="padding:6px;border:1px solid #e2e8f0;">${env.COMMIT_AUTHOR}</td></tr>
                          <tr><td style="padding:6px;border:1px solid #e2e8f0;"><strong>App Desplegada</strong></td><td style="padding:6px;border:1px solid #e2e8f0;"><a href="http://localhost:${env.APP_PORT}">http://localhost:${env.APP_PORT}</a></td></tr>
                          <tr><td style="padding:6px;border:1px solid #e2e8f0;"><strong>Detalle en Jenkins</strong></td><td style="padding:6px;border:1px solid #e2e8f0;"><a href="${env.BUILD_URL}">${env.BUILD_URL}</a></td></tr>
                        </table>
                      </div>
                    </div>
                """
            )
        }
        failure {
            echo '>>> [NOTIFY] Pipeline fallido. Enviando alerta por correo...'
            emailext(
                to: "${env.NOTIFY_EMAIL}",
                subject: "❌ [CI/CD FALLIDO] ${env.JOB_NAME} #${env.BUILD_NUMBER}",
                mimeType: 'text/html',
                body: """
                    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:620px;border:1px solid #fecaca;border-radius:8px;overflow:hidden;">
                      <div style="background:#b91c1c;color:#ffffff;padding:16px 20px;">
                        <h2 style="margin:0;font-size:18px;">❌ Error en Pipeline CI/CD</h2>
                        <p style="margin:4px 0 0 0;font-size:13px;">Job: ${env.JOB_NAME} · Build #${env.BUILD_NUMBER}</p>
                      </div>
                      <div style="padding:18px 20px;color:#1e293b;font-size:14px;">
                        <p>La ejecución del pipeline presentó un fallo. Revise la consola de Jenkins para diagnosticar el error:</p>
                        <p><a href="${env.BUILD_URL}console">${env.BUILD_URL}console</a></p>
                      </div>
                    </div>
                """
            )
        }
        always {
            cleanWs()
        }
    }
}
