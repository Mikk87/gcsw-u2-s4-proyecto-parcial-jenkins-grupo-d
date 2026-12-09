# Imagen personalizada de Jenkins LTS con Docker CLI, Node.js 22 y plugins CI/CD preinstalados
FROM jenkins/jenkins:lts-jdk21

USER root

# Instalar utilidades base, Docker CLI oficial y Node.js 22 LTS
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates \
      curl \
      gnupg \
      lsb-release \
    && install -m 0755 -d /etc/apt/keyrings \
    && curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc \
    && chmod a+r /etc/apt/keyrings/docker.asc \
    && echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
       > /etc/apt/sources.list.d/docker.list \
    && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get update && apt-get install -y --no-install-recommends \
      docker-ce-cli \
      nodejs \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Instalar plugins necesarios de forma determinista
COPY plugins.txt /usr/share/jenkins/ref/plugins.txt
RUN jenkins-plugin-cli --plugin-file /usr/share/jenkins/ref/plugins.txt

# Copiar configuración como código (JCasC) fuera del volumen persistente
COPY casc.yaml /etc/jenkins/casc.yaml

ENV JAVA_OPTS="-Djenkins.install.runSetupWizard=false" \
    CASC_JENKINS_CONFIG="/etc/jenkins/casc.yaml"
