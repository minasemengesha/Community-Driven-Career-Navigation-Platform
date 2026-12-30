        // Step 1: Request OTP.
        emailForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            if (!emailForm.reportValidity()) return;

            const button = document.getElementById('send-otp-btn');

            button.disabled = true;
            button.textContent = 'Sending code...';

            try {
                const result = await sendRequest(
                    '/api/auth/forgot-password.php',
                    emailForm
                );

                showStep('otp');
                showMessage(
                    result.message || 'If an account exists for this email, a verification code has been sent.',
                    'success'
                );

                otpInput.focus();

            } catch (error) {
                showMessage(error.message);

            } finally {
                button.disabled = false;
                button.textContent = 'Send verification code';
            }
        });

        // Step 2: Verify OTP.
        otpForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            if (!otpForm.reportValidity()) return;

            const button = document.getElementById('verify-otp-btn');

            button.disabled = true;
            button.textContent = 'Verifying...';

            const data = new FormData();
            data.append('email', emailInput.value.trim());
            data.append('otp', otpInput.value.trim());

            try {
                const response = await fetch(
                    '/api/auth/verify-recovery-otp.php',
                    {
                        method: 'POST',
                        body: data,
                        credentials: 'same-origin',
                        headers: {
                            'Accept': 'application/json'
                        }
                    }
                );
// Reads the server response before checking the verification result.
                const responseText = await response.text();
                let result;

                try {
                    result = JSON.parse(responseText);
                } catch {
                    throw new Error('The server returned an invalid response.');
                }

                if (!response.ok) {
                    throw new Error(result.message || 'OTP verification failed.');
                }

                showStep('password');
                showMessage(
                    result.message || 'Email verified. You can now create a new password.',
                    'success'
                );

                password.focus();

            } catch (error) {
                showMessage(error.message);

            } finally {
                button.disabled = false;
                button.textContent = 'Verify code';
            }
        });

        // Allow the user to change the email address.
        document.getElementById('back-to-email').addEventListener('click', () => {
            showStep('email');
        });

        // Password confirmation validation.
        function validatePasswords() {
            confirmPassword.setCustomValidity(
                confirmPassword.value === password.value
                    ? ''
                    : 'Passwords do not match.'
            );
        }

        password.addEventListener('input', validatePasswords);
        confirmPassword.addEventListener('input', validatePasswords);

        // Step 3: Save the new password.
        passwordForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            validatePasswords();

            if (!passwordForm.reportValidity()) return;

            const button = document.getElementById('reset-password-btn');

            button.disabled = true;
            button.textContent = 'Updating password...';

            try {
                const result = await sendRequest(
                    '/api/auth/reset-password.php',
                    passwordForm
                );

                passwordForm.reset();
                otpForm.reset();
                emailForm.reset();

                showMessage(
                    result.message || 'Your password has been reset successfully.',
                    'success'
                );

                passwordStep.hidden = true;
                emailStep.hidden = true;
                otpStep.hidden = true;

                setTimeout(() => {
                    // Returns the user to the login page after resetting the password.
                    window.location.href = 'login.html';
                }, 2000);

            } catch (error) {
                showMessage(error.message);

            } finally {
                button.disabled = false;
                button.textContent = 'Reset password';
            }
        });

        // Show and hide passwords.
        document.querySelectorAll('.password-toggle').forEach((toggle) => {
            toggle.addEventListener('click', () => {
                const input = document.getElementById(
                    toggle.dataset.passwordTarget
                );

                const show = input.type === 'password';

                input.type = show ? 'text' : 'password';
                toggle.textContent = show ? 'Hide' : 'Show';

                toggle.setAttribute(
                    'aria-label',
                    show ? 'Hide password' : 'Show password'
                );
            });
        });