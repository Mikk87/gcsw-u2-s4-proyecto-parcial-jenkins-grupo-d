# Proyecto del Primer Parcial: Pipeline CI/CD con Jenkins — Grupo D

**Universidad de Guayaquil**  
**Facultad de Ciencias Matemáticas y Físicas**  
**Carrera de Software**  
**Asignatura:** Gestión de la Configuración del Software (Unidad 2 — Semana 4)  
**Docente:** Ph.D. Franklin Ricardo Parrales Bravo  
**Grupo:** Grupo D  

---

## 🎥 Video de Entrega (YouTube)

> **Enlace al video de evidencia:** *(Pendiente de publicar — pegar aquí el enlace de YouTube)*  
> `https://youtu.be/PENDIENTE`

El video documenta la secuencia completa de pasos y la ejecución exitosa del pipeline en Jenkins:
- Configuración de **Jenkins LTS** con plugins esenciales (Git, GitHub, Pipeline, Stage View, JUnit, Email-ext, JCasC).
- Estructura del proyecto en GitHub (aplicación web + API REST, pruebas unitarias/integración con Jest, `Dockerfile` y `Jenkinsfile`).
- Integración mediante **Webhook real en GitHub** y disparo (*trigger*) automático ante un *commit* en vivo.
- Ejecución completa de las etapas del pipeline CI/CD (**Checkout**, **Build**, **Test** con reporte JUnit y **Deploy** en Docker con Smoke Test `/health`).
- Recepción de la **notificación automática HTML por correo SMTP (Mailpit)** y verificación en vivo de la aplicación desplegada en `http://localhost:3000`.

---

## 🎯 Objetivo de Aprendizaje

Aplicar estrategias de integración y despliegue continuo (**CI/CD**) mediante el uso de **Jenkins** para automatizar el proceso de construcción, pruebas y despliegue de un proyecto de software, asegurando la gestión eficiente de versiones y cambios.

---

## 👥 Integrantes — Grupo D

| # | Integrante | Rol |
| :-: | :--- | :--- |
| 1 | Jefferson Xamir Anchundia Peñaherrera | Estudiante — Grupo D |
| 2 | María Fernanda Chourio Linares | Estudiante — Grupo D |
| 3 | Everaldo Alejandro Fernández Villamar | Estudiante — Grupo D |
| 4 | Mario Mauricio Jacho Cedeño | Estudiante — Grupo D |
| 5 | Rubén Alfredo Quiroga Peralta | Estudiante — Grupo D |
| 6 | Ronny Andrés Sánchez Moriel | Estudiante — Grupo D |
| 7 | Alonso Mikkail Serrano Abarca | Estudiante — Grupo D |
| 8 | Elías Hernán Vera Landázuri | Estudiante — Grupo D |
| 9 | Danna Briggitte Vera Moreira | Estudiante — Grupo D |
| 10 | Luis Enrique Vera Sabando | Estudiante — Grupo D |

---

## 🏗️ Arquitectura del Pipeline CI/CD

```mermaid
flowchart LR
    DEV["Desarrollador<br/>git commit & push"] --> GH["GitHub Repository<br/>(rama main)"]
    GH -- "Webhook HTTP POST<br/>(/github-webhook/)" --> CF["Cloudflare HTTPS Tunnel<br/>(cloudflared)"]
    CF --> JK["Jenkins LTS<br/>(http://localhost:8080)"]
    JK --> S1["1. Checkout<br/>Metadatos Git"]
    S1 --> S2["2. Build<br/>npm ci + build + docker build"]
    S2 --> S3["3. Test<br/>Jest + Supertest + JUnit XML"]
    S3 --> S4["4. Deploy<br/>Docker run :3000 + /health"]
    S4 --> APP["App Desplegada<br/>(http://localhost:3000)"]
    S4 -- "post: emailext SMTP" --> MP["Mailpit Inbox<br/>(http://localhost:8025)"]
```
##Prueba de webhook automático
---

## ⚙️ Herramientas Utilizadas

| Herramienta | Función en el Proyecto |
| :--- | :--- |
| **Git & GitHub** | Control de versiones, repositorio remoto y envío de eventos Webhook (`push`) |
| **Jenkins LTS (Docker + JCasC)** | Orquestador CI/CD con Pipeline declarativo (`Jenkinsfile`), Stage View, JUnit y Email-ext |
| **Docker & Docker Compose** | Contenedorización de la app desplegada y orquestación del entorno CI/CD |
| **Node.js 22 LTS & Express 4** | Aplicación web interactiva y API REST del Tablero de Tareas del Grupo D |
| **Jest 29 + Supertest 7 + jest-junit** | Suite de 13 pruebas unitarias y de integración con reporte XML para Jenkins |
| **Mailpit (SMTP + Web UI)** | Servidor SMTP local para recibir y visualizar notificaciones HTML del pipeline |
| **Cloudflare Quick Tunnel (`cloudflared`)** | Exposición HTTPS segura del Jenkins local para recibir Webhooks reales desde GitHub |

---

## 🚀 Puesta en Marcha Rápida

### 1. Levantar Jenkins, Mailpit y el túnel HTTPS
```powershell
docker compose -f ci/docker-compose.yml up -d --build
```

Servicios disponibles localmente:
- **Jenkins:** `http://localhost:8080` (usuario `admin` / contraseña `admin123`)
- **Mailpit (Notificaciones):** `http://localhost:8025`
- **Aplicación desplegada por el pipeline:** `http://localhost:3000`

### 2. Sincronizar el Webhook real en GitHub
```powershell
.\ci\sync-github-webhook.ps1
```

### 3. Probar la integración continua con un commit
Cualquier `git push origin main` dispara automáticamente el pipeline en Jenkins, ejecuta **Build -> Test -> Deploy**, despliega la nueva versión en `http://localhost:3000` y envía el correo de notificación a `http://localhost:8025`.

---

## 📂 Estructura del Repositorio

```text
gcsw-u2-s4-proyecto-parcial-jenkins-grupo-d/
├── README.md                          # Documentación general, arquitectura y enlace a YouTube
├── Jenkinsfile                        # Pipeline declarativo CI/CD (Checkout, Build, Test, Deploy, Notificaciones)
├── Dockerfile                         # Imagen Docker de producción con HEALTHCHECK y metadatos del build
├── package.json                       # Dependencias y scripts (build, test, test:ci, start)
├── scripts/
│   └── build.js                       # Validación de sintaxis y generación de manifiesto de compilación
├── src/
│   ├── server.js                      # Arranque del servidor HTTP (puerto 3000)
│   ├── app.js                         # Configuración de Express, /health, /api/info y middlewares
│   ├── routes/taskRoutes.js           # Endpoints REST (/api/tasks, /api/stats)
│   ├── services/taskService.js        # Lógica de negocio y validaciones de dominio
│   └── public/                        # Interfaz web del Tablero CI/CD (HTML, CSS, JS)
├── tests/
│   ├── taskService.test.js            # Pruebas unitarias de la lógica de negocio
│   └── api.test.js                    # Pruebas de integración HTTP con Supertest
├── ci/
│   ├── docker-compose.yml             # Stack completo: Jenkins + Mailpit + Cloudflare Tunnel
│   ├── sync-github-webhook.ps1        # Script para registrar/actualizar el Webhook en GitHub
│   └── jenkins/
│       ├── Dockerfile                 # Jenkins LTS + Docker CLI + Node.js 22 + plugins
│       ├── plugins.txt                # Lista de plugins CI/CD instalados automáticamente
│       └── casc.yaml                  # Configuración como código (JCasC + Job DSL)
└── docs/
    ├── Informe-Tecnico-CI-CD-Jenkins-Grupo-D.pdf   # Informe técnico completo (3–5 páginas)
    └── capturas/                      # Evidencias reales del pipeline, Webhook, JUnit y despliegue
```

---

## 📦 Entregables y Estado de Avance

| Entregable | Descripción | Estado |
| :--- | :--- | :-: |
| **Código Fuente + `Jenkinsfile`** | Aplicación web/API comentada, 13 pruebas unitarias/integración, `Dockerfile` y `Jenkinsfile` | ✅ Completado |
| **Pipeline Funcional + Webhook + Notificaciones** | Ejecución automatizada `Build -> Test -> Deploy` disparada por Webhook GitHub + correo SMTP | ✅ Completado |
| **Informe Técnico (PDF, 3–5 páginas)** | Arquitectura, capturas reales, versiones exactas, problemas y soluciones | ✅ Completado |
| **Video en YouTube** | Evidencia audiovisual de la secuencia completa de pasos (enlace en la parte superior) | 🎬 Listo para grabar |

---

## 📊 Rúbrica de Evaluación

| Criterio | Excelente (3 pts) | Bueno (2 pts) | Regular (1 pt) | Deficiente (0 pts) |
| :--- | :--- | :--- | :--- | :--- |
| **Configuración de Jenkins** | Jenkins instalado y configurado correctamente con todos los plugins necesarios. | Configuración funcional pero con plugins faltantes o ajustes menores. | Configuración básica lograda, pero con errores en plugins o conexiones. | Jenkins no funciona o falta la mayoría de los plugins esenciales. |
| **Pipeline CI/CD** | Pipeline completo con etapas de build, test y deploy, totalmente automatizado. | Pipeline funcional pero con una etapa incompleta (e.g., deploy manual). | Pipeline ejecutable pero con errores en pruebas o despliegue. | Pipeline no ejecuta las etapas críticas (build/test/deploy). |
| **Integración con GitHub** | Webhooks configurados correctamente para trigger automático y notificaciones. | Webhooks configurados pero sin notificaciones o triggers inconsistentes. | Configuración parcial; requiere intervención manual para ejecutar. | Sin integración con GitHub. |
| **Informe Técnico** | Documento detallado con explicaciones claras, problemas/soluciones y evidencia en YouTube. | Informe completo con video de YouTube pero con falta de profundidad en algunos aspectos. | Informe básico con video de YouTube pero con omisiones importantes. | Informe incompleto o sin evidencia del pipeline. |
| **Calidad del Código** | Código bien estructurado, con pruebas unitarias y comentarios explicativos. | Código funcional pero con pruebas limitadas o falta de comentarios. | Código funciona pero es confuso o sin pruebas. | Código incompleto o con errores graves. |
P r u e b a   d e   w e b h o o k   c o n   g i t   p u s h  
 