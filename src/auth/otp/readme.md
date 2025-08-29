# OTP Login Service

This service provides One-Time Password (OTP) verification functionality for user authentication.

## Features

### OTP Verification
- Validates user-provided OTP against stored values
- Performs email normalization (lowercase) for consistent matching
- Requires verified user accounts
- Clears OTP after successful verification

### Account Security Measures
- Tracks failed login attempts
- Implements account locking after configurable number of failed attempts
- Enforces timed cooldown periods before allowing new login attempts
- Provides informative error messages with remaining cooldown time

### Session Management
- Creates new sessions with refresh tokens upon successful authentication
- Records user IP address for security tracking
- Includes automatic cleanup of expired sessions for database optimization
- Generates authentication tokens with configurable expiry periods

### Authentication Flow
1. User submits email and OTP
2. System validates user existence and verification status
3. System checks for account lockout conditions
4. OTP is verified against stored value
5. Upon success, authentication tokens are generated
6. Session is created and failed attempt counters are reset

## Configuration
The service utilizes environment variables to control security parameters:
- `ACCOUNT_LOCK_ATTEMPT`: Number of failed attempts before locking account
- `ACCOUNT_LOCK_TIME`: Cooldown period in minutes before allowing new login attempts

## Response
Upon successful verification, the service returns:
- User ID
- Authentication token
- Refresh token
- Two-factor authentication status
