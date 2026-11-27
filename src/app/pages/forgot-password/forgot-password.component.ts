import { Component, OnInit } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from 'src/app/core/services/auth-service/auth.service';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const a = group.get('newPassword')?.value;
  const b = group.get('confirmPassword')?.value;
  if (!a || !b) return null;
  return a === b ? null : { passwordsMismatch: true };
}

@Component({
  selector: 'app-forgot-password',
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss'],
})
export class ForgotPasswordComponent implements OnInit {
  emailForm!: FormGroup;
  passwordForm!: FormGroup;

  submittingEmail = false;
  submittingReset = false;

  /** After forgot-password API succeeds */
  pendingEmail = '';

  /** After OTP modal emits the code */
  pendingCode = '';

  // OTP modal
  otpOpen = false;
  otpVerifying = false;
  otpError = '';
  otpResendSeconds = 0;

  /** Show new-password fields once we have email + code */
  showPasswordStep = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.emailForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });

    this.passwordForm = this.fb.group(
      {
        newPassword: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', [Validators.required]],
      },
      { validators: passwordsMatch },
    );
  }

  // ============================================================
  // STEP 1 — email
  // ============================================================

  onSubmitEmail(): void {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }

    const email = String(this.emailForm.value.email).trim().toLowerCase();
    this.submittingEmail = true;
    this.otpError = '';

    this.authService.forgotPassword(email).subscribe((ok) => {
      this.submittingEmail = false;
      if (!ok) return;

      this.pendingEmail = email;
      this.pendingCode = '';
      this.showPasswordStep = false;

      this.otpResendSeconds = 60;
      this.otpOpen = true;
    });
  }

  // ============================================================
  // OTP MODAL
  // ============================================================

  onOtpVerified(code: string): void {
    // Modal only delivers the code — API runs after passwords
    this.pendingCode = code;
    this.otpOpen = false;
    this.otpError = '';
    this.showPasswordStep = true;
    this.passwordForm.reset();
  }

  onOtpResend(): void {
    if (!this.pendingEmail) return;

    this.otpError = '';
    this.authService.forgotPassword(this.pendingEmail).subscribe((ok) => {
      if (ok) {
        this.otpResendSeconds = 60;
      }
    });
  }

  onOtpClosed(): void {
    this.otpOpen = false;
    this.otpError = '';
  }

  /** User wants to re-enter the code */
  reopenOtp(): void {
    this.otpError = '';
    this.otpResendSeconds =
      this.otpResendSeconds > 0 ? this.otpResendSeconds : 0;
    this.otpOpen = true;
  }

  // ============================================================
  // STEP 3 — new password
  // ============================================================

  onSubmitPassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    if (!this.pendingEmail || !this.pendingCode) {
      this.showPasswordStep = false;
      this.otpOpen = true;
      return;
    }

    const newPassword = this.passwordForm.value.newPassword;
    this.submittingReset = true;

    this.authService
      .resetPassword(this.pendingEmail, this.pendingCode, newPassword)
      .subscribe((ok) => {
        this.submittingReset = false;
        if (!ok) {
          // Wrong/expired code — send them back to OTP
          this.showPasswordStep = false;
          this.pendingCode = '';
          this.otpError = 'Invalid or expired code. Try again or resend.';
          this.otpOpen = true;
          return;
        }

        this.authService.openAuthModal('login', '/account');
        this.router.navigate(['/']);
      });
  }

  useDifferentEmail(): void {
    this.otpOpen = false;
    this.showPasswordStep = false;
    this.pendingEmail = '';
    this.pendingCode = '';
    this.otpError = '';
    this.passwordForm.reset();
  }

  goToLogin(): void {
    this.authService.openAuthModal('login', '/account');
    this.router.navigate(['/']);
  }
}
