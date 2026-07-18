# SentinelOps – Cloud Reliability & Incident Management Platform

[![SentinelOps CI/CD Pipeline](https://github.com/sabre-sre/sentinelops/actions/workflows/cicd.yml/badge.svg)](https://github.com/sabre-sre/sentinelops/actions/workflows/cicd.yml)

**SentinelOps** is an enterprise-grade, full-stack Cloud Reliability & Incident Management platform. Built using **Clean Architecture** principles, the platform integrates AI-based anomaly detection, SRE auto-healing automation, centralized log streaming (Loki/Promtail), and Prometheus alerting pipelines to deliver modern cloud service assurance.

---

## 🏛️ System Architecture

### 1. Application & Observability Flow

```mermaid
graph TD
    User([Browser Client]) -->|HTTP/WebSockets| Frontend[Vite React Client]
    
    subgraph FastAPI_Backend [FastAPI Backend Service]
        Router[API Router] --> UseCases[Use Cases Layer]
        UseCases --> RepoInterface[Repository Contracts]
        
        subgraph SRE_Engines [SRE Logic Daemons]
            ZScore[Z-Score Anomaly Engine]
            AutoHeal[Self-Healing Controller]
        end
    end
    
    subgraph Data_Layer [Data & Observability Infrastructure]
        Postgres[(PostgreSQL DB)]
        Loki[(Grafana Loki Logs)]
        Prometheus[(Prometheus Server)]
    end
    
    Frontend --> Router
    RepoInterface -->|SQLAlchemy| Postgres
    UseCases -.-> SRE_Engines
    
    %% Logs & Metrics Scrapers
    Promtail[Promtail Scraper] -->|Streams Container Logs| Loki
    Prometheus -->|Scrapes Metrics API| Router
    Alertmanager[Alertmanager] -->|Webhook Triggers| Router
```

### 2. AWS EKS Production Infrastructure Network

```mermaid
graph TD
    UserClient([User Client]) -->|HTTPS 443| Route53[AWS Route 53]
    Route53 --> ALB[AWS Application Load Balancer]
    
    subgraph VPC [AWS VPC - us-east-1]
        subgraph PublicSubnets [Public Subnets]
            ALB
        end
        
        subgraph PrivateSubnets [Private Subnets]
            subgraph EKSCluster [Amazon EKS Cluster]
                Ingress[Nginx Ingress Controller] -->|Routes API| ServiceBE[FastAPI Backend Service]
                Ingress -->|Routes App| ServiceFE[React Frontend Service]
                
                ServiceBE --> PodsBE[Backend Pods - EC2 Nodes]
                ServiceFE --> PodsFE[Frontend Pods - EC2 Nodes]
            end
            
            PodsBE --> DB[PostgreSQL Service]
            DB --> DB_Pod[Postgres Pod - EC2 Nodes]
        end
    end
    
    ALB -->|Proxy Requests| Ingress
    
    PodsBE -->|Image Pulls| ECR[(Amazon ECR)]
    PodsFE -->|Image Pulls| ECR
    DB_Pod -->|Mount Disk| EBS[(Amazon EBS Volume)]
    PodsBE -->|Archive Audits / Backups| S3[(Amazon S3 Bucket)]
    
    PodsBE -.->|Assume Role IRSA| IAM[AWS IAM Roles]
    PodsBE -.->|Encryption| KMS[AWS KMS Key]
```

---

## 🛠️ Tech Stack & Directory Structure

*   **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Lucide icons, Axios.
*   **Backend**: Python FastAPI, SQLAlchemy 2.0, PostgreSQL, JWT Authentication.
*   **Observability**: Grafana Loki & Promtail (logging), Prometheus & Alertmanager (metrics).
*   **DevOps & Deployment**: Docker, Docker Compose, Kubernetes, AWS (EKS, ECR, S3, IAM, EC2).
*   **CI/CD**: GitHub Actions.

```
├── .github/workflows/          # CI/CD Workflows
│   └── cicd.yml                # Lint, Test, Docker Build & EKS Autodeploy Pipeline
├── aws/                        # AWS Deployment Configurations
│   ├── eks_cluster.yaml        # eksctl Managed Cluster Specification
│   ├── iam_s3_policy.json      # S3 Access IAM Policies
│   └── deploy_aws.sh           # ECR push, S3 setup, EKS orchestrator bash script
├── kubernetes/                 # Kubernetes Manifests
│   ├── 00-namespace.yaml       # Deployment isolation bounds
│   ├── 01-secrets.yaml         # Base64 encrypted credentials
│   ├── 02-configmap.yaml       # Environment parameters mapping
│   ├── 03-db-storage.yaml      # Postgres Persistent Volume (PV & PVC)
│   ├── 04-db-deployment.yaml   # Postgres StatefulSet + ClusterIP Service
│   ├── 05-backend-deployment.yaml # FastAPI Service + Health Probes
│   ├── 06-frontend-deployment.yaml# Nginx static client frontend deployment
│   ├── 07-ingress.yaml         # Ingress rules (Vite and API gateway mappings)
│   └── 08-hpa.yaml             # Horizontal Pod Autoscaler settings (2-10 replicas)
├── backend/                    # Python FastAPI Backend (Clean Architecture)
│   ├── app/
│   │   ├── domain/             # Business Entities & Repository Contracts
│   │   ├── use_cases/          # Business logic engines (AI detector, healing)
│   │   ├── infrastructure/     # Database models, Alembic setups
│   │   └── interface/          # REST Endpoint Routers & controllers
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/                   # React 19 Frontend (Vite + TypeScript)
│   ├── src/
│   │   ├── domain/             # Mappings types definitions
│   │   ├── presentation/       # Component layouts, pages dashboards
│   │   └── core/               # API clients, routers, contexts
│   ├── Dockerfile
│   └── package.json
└── docker-compose.yml          # Local orchestration environment setup
```

---

## 🧠 SRE Deep Dive (Interview Playbook)

### 1. AI-Based Anomaly Detection Engine
*   **Statistical Math**: The system implements a rolling **Z-Score** calculation over historical telemetry metrics streams.
    $$Z = \frac{|x_t - \mu_{rolling}|}{\sigma_{rolling}}$$
    Where $\mu$ is the rolling mean and $\sigma$ is the rolling standard deviation calculated over baseline history queues.
*   **Threshold Triggering**: Any telemetry deviation crossing $Z > 2.0$ ($95\%$ statistical confidence bounds) triggers an anomaly. Confidence level scales proportionally to $Z = 3.0$ ($100\%$ confidence).
*   **Predictive Failures Map**:
    *   *High RAM Anomaly* $\rightarrow$ Predicts Out-Of-Memory container cluster crash.
    *   *High CPU + Network Traffic Surge* $\rightarrow$ Predicts service gateway depletion due to DDoS spikes.
    *   *Response Latency Spikes + low CPU* $\rightarrow$ Predicts database thread locks / connection pool depletion.
*   **Automated Incidents**: If any metric matches a confidence score $> 80\%$, the backend automatically logs the anomaly and creates a high-priority incident ticket within the platform.

### 2. SRE Automated Self-Healing Daemon
*   **Outage Scan**: Evaluates current telemetry metrics. If it detects a container state is **Paused/Stopped** or a Kubernetes Pod state is **Failed/Error**:
    1.  Logs an `InProgress` self-healing transaction in the PostgreSQL `recovery_logs` audit database.
    2.  Executes healing logic: removes the crashed node from the telemetry crash registers (simulating Docker API container restart commands or Kubernetes cluster reschedules).
    3.  Retries failed transaction jobs queue metrics collectors.
    4.  Updates the transaction audit to `Succeeded`, resets node uptime parameters, and updates the live React dashboards in real-time.

### 3. Centralized Loki Log Streaming
*   **Promtail Integration**: Configured Promtail daemons scrap container log nodes and push streams to Grafana Loki databases using LogQL queries.
*   **Failure Highlighting**: Web terminal consoles run regex maps highlighting warning parameters (orange) and error keywords (red) automatically.

### 4. Alerting & Incident Ingestion
*   **Prometheus Rules**: Scrapes endpoints `/api/v1/telemetry/metrics`. Fires alerts (e.g. CPU $> 85\%$, ContainerPaused, ServiceDown) to Alertmanager.
*   **Alertmanager Webhook**: Pushes firing alerts to backend alert managers. If alerts report `High` or `Critical` severities, the platform auto-spawns high-severity incident tickets and logs notifications.

---

## 🚥 API Reference Manual

| Method | Endpoint | Request Body | Description |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/v1/auth/register` | `{ "email", "password", "role" }` | Registers user (Admin / Engineer) |
| **POST** | `/api/v1/auth/login` | `{ "username", "password" }` | Logs in and retrieves JWT bearer token |
| **GET** | `/api/v1/telemetry/metrics` | *None* | Pulls current system telemetry stream |
| **GET** | `/api/v1/incidents/` | *None* | Queries platform incident tickets list |
| **POST** | `/api/v1/incidents/` | `{ "title", "description", "severity" }` | Manual ticket creation |
| **POST** | `/api/v1/anomalies/evaluate`| `{ "force_metric" }` | Triggers Z-Score calculations sweep |
| **GET** | `/api/v1/anomalies/history` | *None* | Queries database anomaly logs history |
| **POST** | `/api/v1/recovery/trigger-outage`| `{ "target_type", "target_name" }` | Simulates container or pod outages |
| **POST** | `/api/v1/recovery/heal-check`| *None* | Triggers self-healing scripts check |

---

## 🚀 Local Installation Guide

1. **Clone the workspace**:
   ```bash
   git clone -b main https://github.com/Srilathasamantapudi/SentinelOps.git
   cd SentinelOps
   ```

### Option A: Running with Docker Compose (Recommended)
This runs the full stack (Frontend, Backend, Database, Prometheus, Alertmanager, Loki, Promtail) in the background.

1. **Start all services**:
   ```bash
   docker compose up --build -d
   ```
2. **Stop all services**:
   ```bash
   docker compose down
   ```

---

### Option B: Running Locally without Docker (Development Fallback)
If you do not have Docker running, you can run the backend and frontend separately using local servers.

#### 1. Start the Backend (FastAPI + SQLite)
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   * **Windows (PowerShell)**:
     ```powershell
     python -m venv venv
     .\venv\Scripts\Activate.ps1
     ```
   * **macOS / Linux**:
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Run the API server:
   ```bash
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

#### 2. Start the Frontend (Vite + React)
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server (configured on port **3005** to avoid port collisions):
   ```bash
   npm run dev -- --port 3005
   ```

---

### 3. Access URLs
- **React Frontend Dashboard**: [http://localhost:3005](http://localhost:3005)
- **FastAPI Backend OpenAPI Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Prometheus Console** *(Docker only)*: [http://localhost:9090](http://localhost:9090)
- **Grafana Loki Indexer** *(Docker only)*: [http://localhost:3100](http://localhost:3100)
- **Alertmanager** *(Docker only)*: [http://localhost:9093](http://localhost:9093)


---

## ☸️ Production Kubernetes Deployments

Apply manifests sequentially to configure storage claims, secret scopes, and deploy nodes:

```bash
# 1. Create Namespace, Secrets, and ConfigMaps
kubectl apply -f kubernetes/00-namespace.yaml
kubectl apply -f kubernetes/01-secrets.yaml
kubectl apply -f kubernetes/02-configmap.yaml

# 2. Configure persistent DB volume claims
kubectl apply -f kubernetes/03-db-storage.yaml
kubectl apply -f kubernetes/04-db-deployment.yaml

# 3. Deploy Frontend and Backend
kubectl apply -f kubernetes/05-backend-deployment.yaml
kubectl apply -f kubernetes/06-frontend-deployment.yaml

# 4. Set up Ingress and Horizontal Pod Autoscalers
kubectl apply -f kubernetes/07-ingress.yaml
kubectl apply -f kubernetes/08-hpa.yaml
```

---

## 🔮 Future Scope & Extensibility

1.  **Istio Service Mesh Integration**: Implement mutual TLS (mTLS) configurations, traffic splitting rules, and circuit-breaking protocols between backend pods.
2.  **Database Auto-Scaling Cluster**: Transition postgres to Amazon Aurora Serverless mapping write/read clusters dynamically.
3.  **ChatOps SRE Bot**: Extend webhooks to map incident alerts directly to Slack notifications, allowing engineers to resolve pages using commands.

---

## 🎙️ SRE Interview Q&A Cheat Sheet

**Q1: How does your system ensure database high-availability and zero data loss during pod reschedules?**
> "We implement a PersistentVolume (PV) bound to a PersistentVolumeClaim (PVC) using AWS Elastic Block Store (EBS) or standard CSI drivers. When a PostgreSQL pod is rescheduled, the Kubernetes scheduler detaches the EBS volume from the old node and re-attaches it to the new node, ensuring persistent transaction history is preserved."

**Q2: What occurs if a container or pod deployment rollout fails (e.g., ImagePullBackOff or CrashLoopBackOff)?**
> "Our GitHub Actions CI/CD pipeline implements validation gates. After applying new image configurations, it runs `kubectl rollout status` with a timeout threshold. If the deployment fails to stabilize, the script intercepts the failure code, executes `kubectl rollout undo` to roll backend nodes back to the last stable state, and aborts the CI pipeline."

**Q3: Describe how you map IRSA (IAM Roles for Service Accounts) and why it's used.**
> "Instead of sharing static access key credentials to container applications, we bind AWS IAM roles directly to Kubernetes Service Accounts using OpenID Connect (OIDC) identity providers. The backend pod assumes this service account role to read/write backups to the S3 bucket, ensuring security boundaries are maintained."
