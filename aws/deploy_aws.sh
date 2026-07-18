#!/usr/bin/env bash

set -eo pipefail

AWS_REGION="us-east-1"
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
CLUSTER_NAME="sentinelops-cluster"
S3_BUCKET_NAME="sentinelops-logs-backup-${AWS_ACCOUNT_ID}"

BACKEND_REPO="sentinelops-backend"
FRONTEND_REPO="sentinelops-frontend"

echo "=== 1. Building Docker Images ==="
docker build -t ${BACKEND_REPO}:latest -f ../backend/Dockerfile ../backend
docker build -t ${FRONTEND_REPO}:latest -f ../frontend/Dockerfile ../frontend

echo "=== 2. Authenticating with AWS ECR ==="
aws ecr get-login-password --region ${AWS_REGION} | docker login --username AWS --password-stdin ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com

echo "=== 3. Provisioning ECR Repositories ==="
# Backend
aws ecr describe-repositories --repository-names ${BACKEND_REPO} --region ${AWS_REGION} || \
  aws ecr create-repository --repository-name ${BACKEND_REPO} --region ${AWS_REGION}

# Frontend
aws ecr describe-repositories --repository-names ${FRONTEND_REPO} --region ${AWS_REGION} || \
  aws ecr create-repository --repository-name ${FRONTEND_REPO} --region ${AWS_REGION}

echo "=== 4. Pushing Docker Images to AWS ECR ==="
# Backend
docker tag ${BACKEND_REPO}:latest ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${BACKEND_REPO}:latest
docker push ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${BACKEND_REPO}:latest

# Frontend
docker tag ${FRONTEND_REPO}:latest ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${FRONTEND_REPO}:latest
docker push ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${FRONTEND_REPO}:latest

echo "=== 5. Provisioning AWS S3 Bucket for Logs & Backups ==="
if aws s3api head-bucket --bucket ${S3_BUCKET_NAME} 2>/dev/null; then
  echo "Bucket ${S3_BUCKET_NAME} already exists."
else
  aws s3api create-bucket --bucket ${S3_BUCKET_NAME} --region ${AWS_REGION}
  aws s3api put-bucket-encryption --bucket ${S3_BUCKET_NAME} --server-side-encryption-configuration '{
    "Rules": [
      {
        "ApplyServerSideEncryptionByDefault": {
          "SSEAlgorithm": "aws:kms"
        }
      }
    ]
  }'
fi

echo "=== 6. Deploying EKS Cluster (takes ~15 minutes) ==="
eksctl create cluster -f eks_cluster.yaml

echo "=== 7. Binding IAM Policies to Service Account (IRSA) ==="
# Create IAM policy
aws iam create-policy --policy-name SentinelOpsS3Policy --policy-document file://iam_s3_policy.json || echo "Policy already exists"

# Associate IAM policy with EKS Service Account
eksctl create iamserviceaccount \
  --name sentinelops-s3-sa \
  --namespace sentinelops \
  --cluster ${CLUSTER_NAME} \
  --attach-policy-arn arn:aws:iam::${AWS_ACCOUNT_ID}:policy/SentinelOpsS3Policy \
  --approve \
  --override-existing-serviceaccounts

echo "=== 8. Applying Kubernetes Manifests ==="
# Update manifests with ECR image paths
sed -i.bak "s|sentinelops-backend:latest|${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${BACKEND_REPO}:latest|g" ../kubernetes/05-backend-deployment.yaml
sed -i.bak "s|sentinelops-frontend:latest|${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${FRONTEND_REPO}:latest|g" ../kubernetes/06-frontend-deployment.yaml

kubectl apply -f ../kubernetes/00-namespace.yaml
kubectl apply -f ../kubernetes/01-secrets.yaml
kubectl apply -f ../kubernetes/02-configmap.yaml
kubectl apply -f ../kubernetes/03-db-storage.yaml
kubectl apply -f ../kubernetes/04-db-deployment.yaml
kubectl apply -f ../kubernetes/05-backend-deployment.yaml
kubectl apply -f ../kubernetes/06-frontend-deployment.yaml
kubectl apply -f ../kubernetes/07-ingress.yaml
kubectl apply -f ../kubernetes/08-hpa.yaml

echo "=== SentinelOps AWS Cloud Deployment Initiated Successfully ==="
