# Deployment Guide for Render

## Step 1: Push to GitHub

1. Create a new repository on GitHub: https://github.com/new
   - Name: `multiplayer-shooter`
   - Make it Public
   - Don't add README/gitignore

2. Push your code:
```bash
git push -u origin main
```

## Step 2: Deploy on Render

1. Go to https://render.com and sign up (use GitHub account)

2. Click **"New +"** → **"Web Service"**

3. Connect your GitHub account and select the `multiplayer-shooter` repository

4. Configure the service:
   - **Name**: multiplayer-shooter (or any name you want)
   - **Environment**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free

5. Click **"Create Web Service"**

6. Wait 2-3 minutes for deployment

7. Your game will be live at: `https://your-app-name.onrender.com`

## Step 3: Share Your Game!

Once deployed, anyone can play by visiting your URL. Open multiple tabs to test multiplayer!

## Important Notes

- Free tier may sleep after inactivity (takes 30 seconds to wake up)
- First player to join might experience a slight delay
- Upgrade to paid tier for 24/7 uptime

## Troubleshooting

If deployment fails:
- Check the logs in Render dashboard
- Ensure all dependencies are in package.json
- Make sure PORT environment variable is used (already configured)

---

Created by Kanishk Dixit
