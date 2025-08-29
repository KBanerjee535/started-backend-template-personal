# Login Service

## Overview
The Login Service handles user authentication and session management in the application.

## Features
- **User Authentication**: Validates user credentials against the database
- **Token Generation**: Creates JWT tokens for authenticated sessions
- **Session Management**: Handles user login sessions and expiration
- **Two-Factor Authentication (2FA)**: Implements OTP-based verification when enabled
- **Brute Force Protection**: Implements account lockout after a configurable number of failed attempts
- **Account Verification Check**: Ensures only verified accounts can log in
- **OTP Generation and Delivery**: Creates and emails one-time passwords for two-factor authentication
- **Failed Login Tracking**: Monitors failed login attempts with timestamps
- **IP Tracking**: Records the IP address from which login attempts are made
- **Session Cleanup**: Automatically removes expired sessions to maintain database efficiency
- **Error Handling**: Provides specific error messages for different login failure scenarios
