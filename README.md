# MessPulse — AWS Shipit Challenge starter

MessPulse is a mobile-first campus mess feedback portal. Students can anonymously rate a meal, mess location, taste, hygiene and freshness. A live dashboard summarizes ratings and recent comments.

## AWS architecture

- **AWS Amplify Hosting** — hosts the React/Vite frontend and deploys from GitHub.
- **Amazon API Gateway (HTTP API)** — exposes `/feedback` and `/stats` HTTPS endpoints.
- **AWS Lambda (Node.js 22)** — validates feedback and computes dashboard statistics.
- **Amazon DynamoDB** — stores feedback records using on-demand billing.

The backend is provisioned from `template.yaml` using AWS SAM. It creates the API, Lambda function, DynamoDB table and the Lambda's table permissions.

## 1. Deploy the backend in AWS CloudShell

1. Create or sign in to your AWS account. Check the account's Free/Paid plan and region before deploying.
2. Open **AWS CloudShell** in the AWS Console.
3. Upload this project ZIP to CloudShell, or clone your GitHub repository after pushing the project files.
4. In CloudShell, enter the project folder (the one containing `template.yaml`).
5. Run:

   ```bash
   sam build
   sam deploy --guided
   ```

6. For the guided prompts, use a stack name such as `messpulse`, select a region close to you (for example `ap-south-1`), confirm changes, and allow SAM to create the IAM role. Save the output named `MessPulseApiUrl`.

If SAM CLI is not available in CloudShell, install it using the current AWS SAM CLI instructions for CloudShell, or follow the official API Gateway HTTP API + Lambda + DynamoDB console tutorial.

## 2. Connect and deploy the frontend

1. In `frontend/`, create a file named `.env` with:

   ```env
   VITE_API_URL=https://YOUR_API_ID.execute-api.ap-south-1.amazonaws.com
   ```

   Replace the value with the exact `MessPulseApiUrl` output. Do not add a trailing slash.
2. Push the full project to GitHub.
3. In AWS Amplify, choose **Host web app**, connect the GitHub repository, and select the branch containing this project.
4. Set the app's **app root** to `frontend` if Amplify asks for it. Add the environment variable `VITE_API_URL` with the same API URL in Amplify's environment variables, then deploy.

For a local preview:

```bash
cd frontend
npm install
npm run dev
```

For a production build:

```bash
npm run build
```

## 3. Test the deployed application

- Open the Amplify URL on a phone.
- Submit a test rating using clearly identified test feedback.
- Confirm the new record appears in Recent Feedback and the dashboard metrics update.
- Refresh the page and verify that the record remains, proving that it was stored in DynamoDB.
- Capture screenshots of the live app, the AWS architecture/resources, and a successful real test submission.

Optional API checks (replace `API_URL`):

```bash
curl "$API_URL/feedback"
curl "$API_URL/stats"
```

## 4. Challenge submission checklist

- AWS Builder Center profile alias.
- Completed project URL (the public Amplify URL).
- A 60–90 second demonstration video (encouraged).
- Screenshot of the Techfest submission confirmation.
- Complete student verification before submission as instructed in the challenge brief.

## Privacy, security and cost notes

- The app intentionally does not request names, phone numbers, email addresses or student IDs.
- The API currently permits anonymous submissions and public reads of feedback. Do not enter personal or sensitive information in comments. For a production campus rollout, add authentication, moderation, abuse controls and retention rules.
- The API has basic validation and returns only feedback fields collected by the app. Add API throttling / AWS WAF protections before a large public launch.
- DynamoDB uses on-demand billing. AWS account Free Tier terms depend on account age and plan; monitor Billing and Cost Management. Delete the `messpulse` CloudFormation stack after the judging/demo period if you do not need it.
- The frontend uses Google Fonts from a CDN; if external fonts are blocked, it falls back to system fonts.

## Project explanation for judges

**Problem:** Students often have no consistent, measurable channel to report meal quality issues, and mess teams may receive scattered verbal complaints without trend data.

**Solution:** MessPulse collects structured, anonymous meal feedback and turns it into a live dashboard. It highlights average meal ratings, low-rated responses, location patterns and recent comments, helping campus stakeholders prioritize improvements.

**What makes it functional:** Feedback is sent through a deployed HTTPS API, validated in Lambda, persisted in DynamoDB, and retrieved to populate the dashboard. The dashboard refreshes every 30 seconds.
