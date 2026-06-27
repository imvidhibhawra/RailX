import passport from 'passport';
import { Strategy as GoogleStrategy, VerifyCallback } from 'passport-google-oauth20';
import { Strategy as GitHubStrategy } from 'passport-github2';
import * as authService from '../services/auth.service';
import { GoogleProfile, GithubProfile } from '../types';

// ── Serialize / Deserialize ───────────────────────

passport.serializeUser((user: Express.User, done) => {
  done(null, user);
});

passport.deserializeUser((user: Express.User, done) => {
  done(null, user);
});

// ── Google OAuth Strategy ─────────────────────────

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const GOOGLE_CALLBACK_URL =
  process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback';

if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: GOOGLE_CLIENT_ID,
        clientSecret: GOOGLE_CLIENT_SECRET,
        callbackURL: GOOGLE_CALLBACK_URL,
        scope: ['profile', 'email'],
      },
      async (
        _accessToken: string,
        _refreshToken: string,
        profile: { id: string; displayName: string; emails?: { value: string }[]; photos?: { value: string }[] },
        done: VerifyCallback
      ) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) {
            done(new Error('No email found from Google profile'));
            return;
          }

          const googleProfile: GoogleProfile = {
            googleId: profile.id,
            email,
            name: profile.displayName || email.split('@')[0],
            avatarUrl: profile.photos?.[0]?.value,
          };

          const result = await authService.googleAuth(googleProfile, 'oauth', 'google-oauth');

          const userForSession = {
            id: result.user.id,
            name: result.user.name,
            email: result.user.email,
            role: result.user.role,
            twoFactorEnabled: result.user.twoFactorEnabled,
            tokens: result.tokens,
          };

          done(null, userForSession);
        } catch (err) {
          done(err as Error);
        }
      }
    )
  );
} else {
  console.warn('[Passport] Google OAuth not configured - GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET missing');
}

// ── GitHub OAuth Strategy ─────────────────────────

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID || '';
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET || '';
const GITHUB_CALLBACK_URL =
  process.env.GITHUB_CALLBACK_URL || 'http://localhost:5000/api/auth/github/callback';

interface GitHubStrategyProfile {
  id: string;
  displayName: string;
  username: string;
  emails?: { value: string }[];
  photos?: { value: string }[];
}

if (GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET) {
  passport.use(
    new GitHubStrategy(
      {
        clientID: GITHUB_CLIENT_ID,
        clientSecret: GITHUB_CLIENT_SECRET,
        callbackURL: GITHUB_CALLBACK_URL,
        scope: ['user:email'],
      },
      async (
        _accessToken: string,
        _refreshToken: string,
        profile: GitHubStrategyProfile,
        done: (error: Error | null, user?: Record<string, unknown>) => void
      ) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) {
            done(new Error('No email found from GitHub profile. Ensure your GitHub email is public or grant email scope.'));
            return;
          }

          const githubProfile: GithubProfile = {
            githubId: profile.id,
            email,
            name: profile.displayName || profile.username || email.split('@')[0],
            avatarUrl: profile.photos?.[0]?.value,
          };

          const result = await authService.githubAuth(githubProfile, 'oauth', 'github-oauth');

          const userForSession = {
            id: result.user.id,
            name: result.user.name,
            email: result.user.email,
            role: result.user.role,
            twoFactorEnabled: result.user.twoFactorEnabled,
            tokens: result.tokens,
          };

          done(null, userForSession);
        } catch (err) {
          done(err as Error);
        }
      }
    )
  );
} else {
  console.warn('[Passport] GitHub OAuth not configured - GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET missing');
}

export default passport;
