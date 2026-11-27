export interface FaqItem {
  question: string;
  answer: string;
}

export const HIIT_FAQS: readonly FaqItem[] = [
  {
    question: 'Do I need an account to use HIIT Clock?',
    answer:
      'No. You can run any preset workout or build custom timers right away in Guest Mode. Guest timers save to your browser. Sign in with Google or an email link if you want to sync timers across devices, upload period images, or share links.',
  },
  {
    question: 'I used to log in with Facebook. Where are my timers?',
    answer:
      'Facebook login has been retired, but your timers are still there. Go to the Login page and enter the email address connected to your Facebook account to get a one-click sign-in link. Signing in with that email reconnects you to your saved timers.',
  },
  {
    question: 'What keyboard shortcuts work on the timer player?',
    answer:
      'Press Space to play or pause, Left Arrow to restart or jump to the previous period, Right Arrow to skip to the next period, M to cycle the readout display, and R to reset the timer.',
  },
  {
    question: 'How do the 6 timer readout modes work?',
    answer:
      'Tap the big countdown number while playing to cycle through Countdown, Period elapsed, Cycle elapsed, Total workout time, Description, and Period Image. Modes without a description or image are skipped automatically.',
  },
  {
    question: 'How do I switch between the 4 visual skins?',
    answer:
      'Open Settings and pick Classic, Instrument, Sketchbook, or Riso under Appearance. Every skin has the exact same timer controls and features, and your choice saves automatically.',
  },
] as const;
