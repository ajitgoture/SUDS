# Google OAuth 2.0 Setup

SUDS supports "Sign in with Google". To enable this in production, you must configure a project in the Google Cloud Console.

## 1. Create a Project
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project named "SUDS Production".

## 2. Configure OAuth Consent Screen
1. Navigate to **APIs & Services** > **OAuth consent screen**.
2. Select **External** user type.
3. Fill in the App Name, User Support Email, and Developer Contact Information.
4. Add your production domain to the **Authorized domains** list.

## 3. Create Credentials
1. Navigate to **APIs & Services** > **Credentials**.
2. Click **Create Credentials** > **OAuth client ID**.
3. Select **Web application**.
4. Under **Authorized JavaScript origins**, add your exact frontend URL (e.g., `https://www.yourdomain.com`).
5. Under **Authorized redirect URIs**, add your backend callback URL exactly as it appears in your environment configuration (e.g., `https://api.yourdomain.com/api/auth/google/callback`).

## 4. Update Environment Variables
1. Copy the generated **Client ID** to `GOOGLE_CLIENT_ID`.
2. Copy the generated **Client Secret** to `GOOGLE_CLIENT_SECRET`.
3. Set `GOOGLE_CALLBACK_URL` to match the exact Redirect URI you whitelisted above.

*Note: If these values are misconfigured or mismatched, Google will throw a `400: redirect_uri_mismatch` or `401: invalid_client` error.*
