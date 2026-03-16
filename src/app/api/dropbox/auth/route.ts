/**
 * Dropbox OAuth Authentication
 * Handles the OAuth flow to get access token
 */

import { NextRequest, NextResponse } from 'next/server';

const DROPBOX_AUTH_URL = 'https://www.dropbox.com/oauth2/authorize';
const DROPBOX_TOKEN_URL = 'https://www.dropboxapi.com/oauth2/token';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const action = searchParams.get('action');
  const code = searchParams.get('code');

  const appKey = process.env.NEXT_PUBLIC_DROPBOX_APP_KEY;
  const appSecret = process.env.DROPBOX_APP_SECRET;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/dropbox/auth?action=callback`;

  if (!appKey || !appSecret) {
    return NextResponse.json(
      { error: 'Dropbox credentials not configured' },
      { status: 500 }
    );
  }

  // Step 1: Redirect to Dropbox authorization
  if (action === 'start') {
    const params = new URLSearchParams({
      client_id: appKey,
      response_type: 'code',
      redirect_uri: redirectUri,
      token_access_type: 'offline',
    });

    return NextResponse.redirect(`${DROPBOX_AUTH_URL}?${params.toString()}`);
  }

  // Step 2: Handle callback and exchange code for token
  if (action === 'callback' && code) {
    try {
      const tokenResponse = await fetch(DROPBOX_TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          code,
          grant_type: 'authorization_code',
          client_id: appKey,
          client_secret: appSecret,
          redirect_uri: redirectUri,
        }).toString(),
      });

      if (!tokenResponse.ok) {
        const error = await tokenResponse.text();
        console.error('Token exchange failed:', error);
        return NextResponse.json(
          { error: 'Failed to get access token' },
          { status: 400 }
        );
      }

      const tokenData = (await tokenResponse.json()) as {
        access_token: string;
        token_type: string;
        expires_in?: number;
      };

      // Redirect back to settings with token
      const redirectUrl = new URL('/settings/backup', request.nextUrl.origin);
      redirectUrl.searchParams.set('dropboxToken', tokenData.access_token);
      redirectUrl.searchParams.set('status', 'success');

      return NextResponse.redirect(redirectUrl.toString());
    } catch (error) {
      console.error('OAuth callback error:', error);
      const redirectUrl = new URL('/settings/backup', request.nextUrl.origin);
      redirectUrl.searchParams.set('status', 'error');
      redirectUrl.searchParams.set('message', 'Authentication failed');
      return NextResponse.redirect(redirectUrl.toString());
    }
  }

  return NextResponse.json(
    { error: 'Invalid request' },
    { status: 400 }
  );
}
