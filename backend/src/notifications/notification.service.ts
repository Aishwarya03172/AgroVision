/**
 * Notification channel adapters (email, SMS, push, in-app).
 */
export const notificationService = {
  async send(_userId: string, _title: string, _body: string) {
    // Wire email/SMS/push providers here
    return { queued: true };
  },
};
