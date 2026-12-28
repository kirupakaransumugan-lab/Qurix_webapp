# Putting Qurix online (AWS EC2)

One Ubuntu server runs everything:

```
Visitor ──> nginx ──> /       the built React site (frontend/dist)
                 └──> /api/   FastAPI on 127.0.0.1:3001 ──> MySQL (same server)
                                                       └──> backend/uploads/
Every night: database copy ──> /var/backups/qurix and your S3 bucket
```

Commands that start with `sudo` run on the server. Commands marked **On your computer** run in PowerShell on your PC.

---

## 1. Create the server (AWS console)

1. Sign in to AWS and pick the region **Asia Pacific (Mumbai) ap-south-1** (top right).
2. **EC2 → Launch instance**
   - Name: `qurix`
   - Image: **Ubuntu Server 24.04 LTS**
   - Type: **t3.small** (2 GB, covered by the free plan credits)
   - Key pair: create one, type RSA, `.pem`. Keep the downloaded file safe: it is the only way in.
   - Network: create a security group that allows:
     - SSH (22) from **My IP** only
     - HTTP (80) and HTTPS (443) from anywhere
   - Storage: **30 GB gp3**
3. **EC2 → Elastic IPs → Allocate**, then **Associate** it with the `qurix` server. This address never changes; your domain will point to it later. Write it down: it's `SERVER_IP` below.

> The free plan ends after 6 months or when the credits run out. Upgrade the account to paid before that, or AWS can close it and delete the server.

## 2. Connect

**On your computer:**

```powershell
ssh -i C:\path\to\qurix-key.pem ubuntu@SERVER_IP
```

## 3. Install the software

```bash
sudo apt update && sudo apt -y upgrade
sudo apt -y install nginx mysql-server python3-venv
sudo snap install node --classic --channel=24   # the same Node as your computer
sudo snap install aws-cli --classic

# 2 GB of swap: spare memory on disk, so a big 3D model can't crash the server
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab

# The user the API runs as. It can't log in.
sudo useradd --system --create-home --shell /usr/sbin/nologin qurix
```

## 4. Create the database

```bash
sudo mysql
```

Inside MySQL, choose **your own strong password** in place of `CHOOSE_A_PASSWORD`:

```sql
CREATE DATABASE qurix CHARACTER SET utf8mb4;
CREATE USER 'qurix'@'localhost' IDENTIFIED BY 'CHOOSE_A_PASSWORD';
GRANT ALL PRIVILEGES ON qurix.* TO 'qurix'@'localhost';
EXIT;
```

## 5. Send the code to the server

Only committed work is sent, so commit your changes first.

**On your computer**, in `S:\qurix-website`:

```powershell
git archive --format=tar.gz -o qurix.tar.gz HEAD
scp -i C:\path\to\qurix-key.pem qurix.tar.gz ubuntu@SERVER_IP:~
```

**On the server:**

```bash
sudo mkdir -p /opt/qurix
sudo tar -xzf ~/qurix.tar.gz -C /opt/qurix
sudo cp /opt/qurix/deploy/mysql-small.cnf /etc/mysql/mysql.conf.d/zz-qurix.cnf
sudo systemctl restart mysql
```

## 6. The backend's settings

```bash
sudo nano /opt/qurix/backend/.env
```

Type these lines, with the password you chose in step 4:

```
DB_HOST=localhost
DB_PORT=3306
DB_USER=qurix
DB_PASSWORD=the_password_from_step_4
DB_NAME=qurix
```

Then the mailbox that sends the 6-digit login codes, and the Google button (see section 12 for where they come from):

```
SMTP_HOST=mail.yourdomain.lk
SMTP_PORT=465
SMTP_USER=no-reply@yourdomain.lk
SMTP_PASSWORD=the_mailbox_password
MAIL_FROM=no-reply@yourdomain.lk
GOOGLE_CLIENT_ID=the_web_client_id.apps.googleusercontent.com
```

**Without the SMTP lines nobody can register or reset a password:** both need an emailed code. Logging in with a password or Google works without them.

Save with Ctrl+O, Enter, Ctrl+X. Then:

```bash
sudo chown -R qurix:qurix /opt/qurix
sudo chmod 600 /opt/qurix/backend/.env   # only the API can read the password
```

## 7. Install and start the backend

```bash
cd /opt/qurix/backend
sudo -u qurix python3 -m venv .venv
sudo -u qurix .venv/bin/pip install -r requirements.txt
sudo -u qurix mkdir -p uploads/products
sudo -u qurix .venv/bin/python -m app.setup_db

sudo cp /opt/qurix/deploy/qurix-api.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now qurix-api
curl http://127.0.0.1:3001/api/health      # should answer {"ok":true}
```

## 8. Build the website and turn on nginx

```bash
cd /opt/qurix/frontend
sudo -u qurix npm ci
sudo -u qurix npm run build

sudo cp /opt/qurix/deploy/nginx-qurix.conf /etc/nginx/sites-available/qurix
sudo ln -sf /etc/nginx/sites-available/qurix /etc/nginx/sites-enabled/qurix
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

Open `http://SERVER_IP` in your browser. The site should load.

> Until HTTPS is on (step 11), passwords travel unencrypted. Test with a throwaway account only. Don't create your real admin account yet.

## 9. Backups

**a. Snapshots of the whole disk.** In the console: **EC2 → Lifecycle Manager → Create policy**, target the `qurix` server, every day, keep 7.

**b. Database and files to S3**

1. **S3 → Create bucket** in Mumbai, for example `qurix-backups-<some numbers>`. Leave **Block all public access** on, and turn **Bucket Versioning** on. Then, under the bucket's **Management → Lifecycle rules**, add a rule that deletes noncurrent versions after 30 days.
2. **IAM → Roles → Create role** → AWS service → EC2. Skip the ready-made policies, create the role (`qurix-backup`), then add this inline policy, with your bucket name:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       { "Effect": "Allow", "Action": "s3:ListBucket", "Resource": "arn:aws:s3:::YOUR-BUCKET" },
       { "Effect": "Allow", "Action": "s3:PutObject", "Resource": "arn:aws:s3:::YOUR-BUCKET/*" }
     ]
   }
   ```

   The server can only add files to this one bucket and can't read or delete them. With versioning on, even writing over a file keeps the old copy for 30 days. Someone who breaks into the server can't erase your backups.
3. **EC2 → the `qurix` server → Actions → Security → Modify IAM role** → `qurix-backup`.

   The server gets permission through this role, so no AWS keys are ever stored on it.

**c. Turn it on:**

```bash
sudo cp /opt/qurix/deploy/qurix-backup.cron /etc/cron.d/qurix-backup
sudo nano /etc/cron.d/qurix-backup          # fill in BUCKET=your-bucket-name
sudo BUCKET=your-bucket-name bash /opt/qurix/deploy/backup.sh   # try it once now
```

**d. Try restoring once**, so you know it works before you need it:

```bash
sudo mysql -e "CREATE DATABASE qurix_restore_test"
gunzip -c /var/backups/qurix/db-YYYY-MM-DD.sql.gz | sudo mysql qurix_restore_test
sudo mysql qurix_restore_test -e "SELECT COUNT(*) FROM products"   # your products are there
sudo mysql -e "DROP DATABASE qurix_restore_test"
```

## 10. Add the domain

1. At your domain seller, add two **A records**: `@` and `www`, both pointing to `SERVER_IP`. They can take from a few minutes to a few hours to work.
2. On the server, put your domain in the nginx file:

   ```bash
   sudo nano /etc/nginx/sites-available/qurix   # server_name yourdomain.lk www.yourdomain.lk;
   sudo nginx -t && sudo systemctl reload nginx
   ```

## 11. Turn on HTTPS

```bash
sudo snap install --classic certbot
sudo ln -sf /snap/bin/certbot /usr/bin/certbot
sudo certbot --nginx -d yourdomain.lk -d www.yourdomain.lk
```

Choose to redirect HTTP to HTTPS. The certificate renews by itself.

Now make your real admin account: register on the site, then:

```bash
sudo mysql qurix -e "UPDATE users SET role = 'admin' WHERE email = 'your@email';"
```

## 12. Login codes, Google and request limits

**The mailbox (cPanel of the domain's email host).** Email → Email Accounts → Create: `no-reply@yourdomain.lk`.
Its "Connect Devices" page shows the server name and port (465). Check Email → Email Deliverability: SPF and DKIM
should be valid, or the codes land in spam. Test from the server that the mail server answers on 465:

```bash
openssl s_client -connect mail.yourdomain.lk:465 -servername mail.yourdomain.lk </dev/null | openssl x509 -noout -subject -ext subjectAltName
```

The certificate must name `mail.yourdomain.lk` (or `*.yourdomain.lk`). Send yourself a real code before relying on it.

**Google** (in the business's own Google account): console.cloud.google.com → new project → APIs & Services →
OAuth consent screen (External, app name, support email, authorized domain `yourdomain.lk`) → Credentials →
Create OAuth client ID → Web application → Authorized JavaScript origins: `https://yourdomain.lk` and, for the PC,
`http://localhost:5173`. No redirect URI and no client secret are needed: only the client ID goes in `.env`.

**Request limits in nginx.** The zone must exist before the site file can use it:

```bash
sudo cp /opt/qurix/deploy/nginx-limits.conf /etc/nginx/conf.d/qurix-limits.conf
sudo nano /etc/nginx/sites-available/qurix
```

Don't copy `nginx-qurix.conf` over the live file again: that would remove certbot's HTTPS part. Instead, in the
`listen 443` part, add the two `limit_req` lines to `location /api/`, and the `location /api/images/` block, as they
are in `deploy/nginx-qurix.conf`. Then `sudo nginx -t && sudo systemctl reload nginx`.

---

## Updating the site later

**On your computer** (after committing):

```powershell
git archive --format=tar.gz -o qurix.tar.gz HEAD
scp -i C:\path\to\qurix-key.pem qurix.tar.gz ubuntu@SERVER_IP:~
```

**On the server.** `.env`, `uploads/` and `.venv` aren't in the archive, so they are kept:

```bash
sudo tar -xzf ~/qurix.tar.gz -C /opt/qurix && sudo chown -R qurix:qurix /opt/qurix
cd /opt/qurix/backend
sudo -u qurix .venv/bin/pip install -r requirements.txt
sudo -u qurix .venv/bin/python -m app.setup_db
cd /opt/qurix/frontend && sudo -u qurix npm ci && sudo -u qurix npm run build
sudo systemctl restart qurix-api
```

## When something is wrong

| See | Command |
|---|---|
| Is the API running? | `systemctl status qurix-api` |
| The API's messages | `sudo journalctl -u qurix-api -n 100` |
| nginx errors | `sudo tail -n 50 /var/log/nginx/error.log` |
| Last night's backup | `sudo journalctl -t qurix-backup -n 20` |
| Memory use | `free -h` |
| Disk space | `df -h /` |
