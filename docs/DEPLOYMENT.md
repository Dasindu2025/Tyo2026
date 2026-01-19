# Tyotrack Deployment Guide

## Prerequisites

### Server Requirements

- **OS**: Ubuntu 20.04 LTS or later
- **CPU**: 2+ cores
- **RAM**: 4GB minimum (8GB recommended)
- **Storage**: 20GB+ available
- **Docker**: 24.0.0+
- **Docker Compose**: 2.20.0+

### Domain & SSL

- Domain name pointing to your server
- SSL certificate (Let's Encrypt recommended)

---

## Installation Steps

### 1. Server Setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installations
docker --version
docker-compose --version
```

### 2. Clone Repository

```bash
# Create application directory
sudo mkdir -p /opt/tyotrack
sudo chown $USER:$USER /opt/tyotrack
cd /opt/tyotrack

# Clone from GitHub
git clone https://github.com/yourusername/tyotrack.git .
```

### 3. Configure Environment

```bash
# Copy environment template
cp .env.example .env

# Edit configuration
nano .env
```

**Required Variables**:

```env
# Database
POSTGRES_PASSWORD=<secure-password>
DATABASE_URL=postgresql://postgres:<secure-password>@db:5432/tyotrack

# Redis
REDIS_PASSWORD=<secure-redis-password>

# JWT
JWT_SECRET=<min-32-character-secret>

# API
CORS_ORIGINS=https://yourdomain.com

# Frontend
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

### 4. SSL Configuration

#### Option A: Let's Encrypt (Recommended)

```bash
# Install Certbot
sudo apt install certbot

# Get certificate
sudo certbot certonly --standalone -d yourdomain.com -d api.yourdomain.com

# Certificates will be in:
# /etc/letsencrypt/live/yourdomain.com/fullchain.pem
# /etc/letsencrypt/live/yourdomain.com/privkey.pem
```

#### Option B: Custom Certificate

Place your certificates in:

```bash
/opt/tyotrack/ssl/cert.pem
/opt/tyotrack/ssl/key.pem
```

### 5. Nginx Configuration

Create `/opt/tyotrack/nginx.conf`:

```nginx
events {
    worker_connections 1024;
}

http {
    upstream api {
        server api:3000;
    }

    upstream web {
        server web:3001;
    }

    # Redirect HTTP to HTTPS
    server {
        listen 80;
        server_name yourdomain.com api.yourdomain.com;
        return 301 https://$server_name$request_uri;
    }

    # Main application
    server {
        listen 443 ssl http2;
        server_name yourdomain.com;

        ssl_certificate /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers HIGH:!aNULL:!MD5;

        location / {
            proxy_pass http://web;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_cache_bypass $http_upgrade;
        }
    }

    # API subdomain
    server {
        listen 443 ssl http2;
        server_name api.yourdomain.com;

        ssl_certificate /etc/nginx/ssl/cert.pem;
        ssl_certificate_key /etc/nginx/ssl/key.pem;

        location / {
            proxy_pass http://api;
            proxy_http_version 1.1;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
}
```

### 6. Build and Deploy

```bash
# Build Docker images
docker-compose build

# Start services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
```

### 7. Database Migration

```bash
# Run migrations
docker-compose exec api npm run db:migrate

# Verify
docker-compose exec api npm run db:verify
```

### 8. Create Initial Admin

```bash
# Access API container
docker-compose exec api sh

# Run seed script or create manually
npm run db:seed:admin
```

---

## Post-Deployment

### Health Checks

```bash
# API health
curl https://api.yourdomain.com/health

# Web health
curl https://yourdomain.com
```

### SSL Auto-Renewal

```bash
# Create renewal cron job
sudo crontab -e

# Add line:
0 0 1 * * certbot renew --quiet && docker-compose restart nginx
```

### Automated Backups

Create `/opt/tyotrack/backup.sh`:

```bash
#!/bin/bash
BACKUP_DIR="/opt/backups"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# Database backup
docker-compose exec -T db pg_dump -U postgres tyotrack | gzip > $BACKUP_DIR/db_$DATE.sql.gz

# Keep last 30 days
find $BACKUP_DIR -name "db_*.sql.gz" -mtime +30 -delete

echo "Backup completed: $DATE"
```

Make executable and schedule:

```bash
chmod +x /opt/tyotrack/backup.sh

# Add to crontab (daily at 2 AM)
0 2 * * * /opt/tyotrack/backup.sh >> /var/log/tyotrack-backup.log 2>&1
```

---

## Monitoring Setup

### Log Aggregation

```bash
# View logs
docker-compose logs -f --tail=100

# Specific service
docker-compose logs -f api

# Export to file
docker-compose logs > logs.txt
```

### Resource Monitoring

```bash
# Container stats
docker stats

# Disk usage
docker system df
```

---

## Maintenance

### Updates

```bash
cd /opt/tyotrack

# Pull latest code
git pull origin main

# Rebuild images
docker-compose build

# Zero-downtime deployment
docker-compose up -d --no-deps --build api
docker-compose up -d --no-deps --build web

# Run migrations
docker-compose exec api npm run db:migrate
```

### Database Maintenance

```bash
# Vacuum database
docker-compose exec db psql -U postgres -d tyotrack -c "VACUUM ANALYZE;"

# Check size
docker-compose exec db psql -U postgres -d tyotrack -c "SELECT pg_size_pretty(pg_database_size('tyotrack'));"
```

### Cleanup

```bash
# Remove unused images
docker image prune -a

# Remove unused volumes
docker volume prune

# Full cleanup
docker system prune -a --volumes
```

---

## Troubleshooting

### Service Won't Start

```bash
# Check logs
docker-compose logs <service-name>

# Restart service
docker-compose restart <service-name>

# Rebuild
docker-compose up -d --force-recreate <service-name>
```

### Database Connection Issues

```bash
# Verify database is running
docker-compose ps db

# Check connection
docker-compose exec db psql -U postgres -c "SELECT 1;"

# Reset database (CAUTION: data loss)
docker-compose down -v
docker-compose up -d
```

### High Memory Usage

```bash
# Check stats
docker stats

# Restart services
docker-compose restart

# Set memory limits in docker-compose.yml:
services:
  api:
    mem_limit: 1g
```

### SSL Certificate Issues

```bash
# Test certificate
openssl s_client -connect yourdomain.com:443

# Renew manually
sudo certbot renew

# Restart nginx
docker-compose restart nginx
```

---

## Security Checklist

- [ ] Change all default passwords
- [ ] Enable firewall (ufw)
- [ ] Configure fail2ban
- [ ] Set up automated backups
- [ ] Enable SSL/TLS
- [ ] Restrict database access
- [ ] Update regularly
- [ ] Monitor logs
- [ ] Use secrets management
- [ ] Enable rate limiting

---

## Performance Tuning

### Database

```sql
-- Add indexes (already in migration 004)
-- Configure PostgreSQL
```

Edit `/var/lib/postgresql/data/postgresql.conf`:

```conf
shared_buffers = 256MB
effective_cache_size = 1GB
maintenance_work_mem = 64MB
max_connections = 100
```

### Redis

```conf
maxmemory 256mb
maxmemory-policy allkeys-lru
```

### nginx

```nginx
worker_processes auto;
worker_connections 2048;

gzip on;
gzip_types text/plain text/css application/json application/javascript;

client_max_body_size 10M;
```

---

## Scaling

### Vertical Scaling

Increase server resources:

- CPU: 4+ cores
- RAM: 16GB+
- Storage: SSD recommended

### Horizontal Scaling

Run multiple API instances:

```yaml
services:
  api:
    deploy:
      replicas: 3
```

Add load balancer (nginx):

```nginx
upstream api {
    least_conn;
    server api-1:3000;
    server api-2:3000;
    server api-3:3000;
}
```

---

## Support

- Documentation: https://docs.tyotrack.com
- Issues: https://github.com/yourusername/tyotrack/issues
- Email: support@tyotrack.com
