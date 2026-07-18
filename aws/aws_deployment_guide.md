# AWS Production Deployment Guide

This guide details the step-by-step SRE playbook to provision, secure, and deploy **SentinelOps** on AWS using Amazon EKS, ECR, S3, IAM, and EC2.

---

## 🏗️ Production Architecture Diagram

```mermaid
graph TD
    User([User Client]) -->|HTTPS 443| Route53[AWS Route 53]
    Route53 --> ALB[AWS Application Load Balancer]
    
    subgraph VPC [AWS VPC - us-east-1]
        subgraph PublicSubnets [Public Subnets]
            ALB
        end
        
        subgraph PrivateSubnets [Private Subnets]
            subgraph EKSCluster [Amazon EKS Cluster]
                Ingress[Nginx Ingress Controller] -->|Routes API| ServiceBE[FastAPI Backend Service]
                Ingress -->|Routes App| ServiceFE[React Frontend Service]
                
                ServiceBE --> PodsBE[Backend Pods x2 - EC2 Nodes]
                ServiceFE --> PodsFE[Frontend Pods x1 - EC2 Nodes]
            end
            
            PodsBE --> DB[PostgreSQL Service]
            DB --> DB_Pod[Postgres Pod - EC2 Nodes]
        end
    end
    
    ALB -->|Proxy Requests| Ingress
    
    %% Storage & Registries (External)
    PodsBE -->|Image Pulls| ECR[(Amazon ECR)]
    PodsFE -->|Image Pulls| ECR
    DB_Pod -->|Mount Disk| EBS[(Amazon EBS Volume)]
    PodsBE -->|Archive Audits / Backups| S3[(Amazon S3 Bucket)]
    
    %% Security & Identity
    PodsBE -.->|Assume Role IRSA| IAM[AWS IAM Roles]
    PodsBE -.->|Encryption| KMS[AWS KMS Key]
    DB_Pod -.->|Encryption| KMS
```

---

## 🛠️ Prerequisites

Before executing the deployment, ensure the following command-line utilities are installed and configured locally:

1. **AWS CLI v2**: Configured with credentials possessing administrative roles (`AdministratorAccess`).
   ```bash
   aws configure
   ```
2. **Docker Desktop**: Running locally to execute image compilations.
3. **eksctl**: The official CLI helper to manage EKS clusters.
4. **kubectl**: Kubernetes CLI utility.

---

## 🚀 Step-by-Step Deployment

### Step 1: ECR Registry Setup & Authenticate
Log in to AWS Elastic Container Registry (ECR) to allow local Docker pushing:
```bash
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com
```

### Step 2: Build & Push Images
Compile production Docker builds, tag them with the ECR domain, and push:
```bash
# Build Backend
docker build -t sentinelops-backend:latest -f ../backend/Dockerfile ../backend
docker tag sentinelops-backend:latest <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/sentinelops-backend:latest
docker push <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/sentinelops-backend:latest

# Build Frontend
docker build -t sentinelops-frontend:latest -f ../frontend/Dockerfile ../frontend
docker tag sentinelops-frontend:latest <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/sentinelops-frontend:latest
docker push <AWS_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/sentinelops-frontend:latest
```

### Step 3: Create the Amazon EKS Cluster
Deploy the managed cluster configuration using `eksctl`. This command provisions a VPC, NAT gateways, security groups, and 2 private managed EC2 worker nodes:
```bash
eksctl create cluster -f eks_cluster.yaml
```

### Step 4: Configure IAM Roles for Service Accounts (IRSA)
This grants the backend pods permission to write audit backups to S3 securely without distributing permanent AWS credential keys to containers:
```bash
# Create the IAM Policy
aws iam create-policy --policy-name SentinelOpsS3Policy --policy-document file://iam_s3_policy.json

# Bind service account to the EKS Cluster
eksctl create iamserviceaccount \
  --name sentinelops-s3-sa \
  --namespace sentinelops \
  --cluster sentinelops-cluster \
  --attach-policy-arn arn:aws:iam::<AWS_ACCOUNT_ID>:policy/SentinelOpsS3Policy \
  --approve
```

### Step 5: Update & Apply Manifests
Replace image tags in deployment manifests with the pushed ECR paths, then apply:
```bash
kubectl apply -f ../kubernetes/00-namespace.yaml
kubectl apply -f ../kubernetes/01-secrets.yaml
kubectl apply -f ../kubernetes/02-configmap.yaml
kubectl apply -f ../kubernetes/03-db-storage.yaml
kubectl apply -f ../kubernetes/04-db-deployment.yaml
kubectl apply -f ../kubernetes/05-backend-deployment.yaml
kubectl apply -f ../kubernetes/06-frontend-deployment.yaml
kubectl apply -f ../kubernetes/07-ingress.yaml
kubectl apply -f ../kubernetes/08-hpa.yaml
```

---

## 🔒 Security Best Practices Checklist

1. **Enable AWS KMS (Key Management Service) Encryption**:
   - Encrypt EBS database volumes using a customer-managed key.
   - Encrypt the S3 logs backup bucket with KMS (`aws:kms` rule).
2. **Network Isolation**:
   - Worker nodes are placed in **Private Subnets**. Access is gated via NAT Gateways.
   - Restrict database Security Groups to allow incoming requests *only* from EKS worker node security groups on port 5432.
3. **Ingress HTTPS Binding (SSL)**:
   - Configure ACM (AWS Certificate Manager) and annotate the Ingress manifest with:
     ```yaml
     alb.ingress.kubernetes.io/certificate-arn: arn:aws:acm:us-east-1:<ACCOUNT_ID>:certificate/<CERT_UUID>
     alb.ingress.kubernetes.io/listen-ports: '[{"HTTP": 80}, {"HTTPS": 443}]'
     ```
4. **Least Privilege IAM**:
   - Ensure the S3 IAM policy restricts access *only* to the dedicated bucket `sentinelops-logs-backup`.
