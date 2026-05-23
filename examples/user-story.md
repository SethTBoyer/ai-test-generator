# User Story: Password Reset

**As a** registered user who has forgotten my password,
**I want to** request a password reset link via email,
**So that** I can regain access to my account securely.

## Acceptance Criteria

1. The user enters their registered email address on the "Forgot Password" page.
2. If the email exists in the system, a reset link is sent to that address.
3. The reset link expires after 30 minutes.
4. The reset link can only be used once.
5. For security, the system shows the same confirmation message whether or not
   the email exists (to avoid leaking which emails are registered).
6. The new password must meet the password policy (min 8 chars, at least one
   number and one uppercase letter).
7. After a successful reset, the user is redirected to the login page.
