# SwapCoin Mobile App

Cross-platform mobile application for SwapCoin, built with React Native and Expo.

## Features

- 🚀 **Instant Swaps** - Exchange 1500+ cryptocurrencies instantly
- 🔒 **Privacy Protection** - Three levels of coin mixing (Tornado Cash, CoinJoin, CoinParty)
- 🤖 **AI Agent Integration** - Compatible with OpenClaw and ZeroClaw
- 📱 **Cross-Platform** - iOS and Android support
- 📷 **QR Code Scanner** - Easy address scanning
- 🔔 **Push Notifications** - Real-time order updates
- 🌙 **Dark Mode** - Beautiful dark theme
- 🌍 **Multi-Language** - English and Chinese support

## Tech Stack

- **Framework**: React Native + Expo
- **Navigation**: Expo Router
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query)
- **Styling**: StyleSheet + CSS-in-JS
- **Animations**: React Native Reanimated
- **Wallet Connection**: Web3Modal + Wagmi
- **Localization**: i18next

## Prerequisites

- Node.js 18+ 
- npm or yarn
- Expo CLI
- iOS: macOS with Xcode (for iOS development)
- Android: Android Studio (for Android development)

## Installation

```bash
# Install dependencies
npm install

# Or with pnpm
pnpm install
```

## Development

### Start Development Server

```bash
# Start Expo development server
npm start

# Or
npx expo start
```

### Run on iOS Simulator

```bash
npm run ios
```

### Run on Android Emulator

```bash
npm run android
```

### Environment Variables

Create a `.env` file in the root:

```env
EXPO_PUBLIC_API_URL=https://api.swapcoin.io/v1
EXPO_PUBLIC_WS_URL=wss://api.swapcoin.io/ws
```

## Building

### Development Build

```bash
# Build for iOS
npx eas build --platform ios --profile development

# Build for Android
npx eas build --platform android --profile development
```

### Preview Build (Internal Distribution)

```bash
# Build preview for iOS
npx eas build --platform ios --profile preview

# Build preview for Android (APK)
npx eas build --platform android --profile preview
```

### Production Build

```bash
# Build for App Store
npx eas build --platform ios --profile production

# Build for Play Store
npx eas build --platform android --profile production
```

### Local Build (without EAS)

```bash
# iOS - requires macOS and Xcode
npx expo run:ios

# Android
npx expo run:android
```

## Project Structure

```
src/
├── app/                    # Expo Router screens
│   ├── _layout.tsx        # Root layout with providers
│   ├── index.tsx          # Home screen with swap form
│   ├── swap.tsx           # Swap confirmation
│   ├── privacy-swap.tsx   # Privacy swap screen
│   ├── order/
│   │   └── [id].tsx       # Order details
│   ├── history.tsx        # Order history
│   ├── settings.tsx       # App settings
│   └── scan.tsx           # QR code scanner
├── components/            # Reusable components
│   ├── Button.tsx
│   ├── CurrencySelect.tsx
│   ├── PrivacySelector.tsx
│   ├── SwapForm.tsx
│   └── QuoteCard.tsx
├── hooks/                 # Custom hooks
│   ├── useCurrencies.ts
│   ├── useOrder.ts
│   └── useMixing.ts
├── services/             # API services
│   ├── api.ts
│   └── websocket.ts
├── store/                # Zustand stores
│   ├── theme.ts
│   └── swap.ts
├── types/                # TypeScript types
│   └── index.ts
├── constants/            # Constants
│   └── theme.ts
├── i18n/                 # Localization
│   ├── config.ts
│   └── locales/
│       ├── en.json
│       └── zh.json
└── utils/                # Utility functions
```

## Privacy Features

The mobile app supports three privacy levels:

### 🔓 Standard
- No mixing, standard swap
- Fastest execution (~5 min)
- Lowest fees (0.5%)

### 🔒 Enhanced
- Input mixing only
- Tornado Cash or CoinJoin
- 15-30 minutes
- 0.6% fee (0.5% + 0.1% mixing)

### 🛡️ Maximum
- Double mixing (input + output)
- Time delays
- 30-120 minutes
- 1.5% fee (0.5% + 1.0% mixing)

## Wallet Integration

Supports all major wallets via WalletConnect:

- MetaMask
- Trust Wallet
- Rainbow
- Coinbase Wallet
- Ledger Live
- And 100+ more

## Push Notifications

The app uses Expo Push Notifications for:

- Order status updates
- Deposit confirmations
- Swap completions
- Mixing progress updates
- Price alerts

## Customization

### Adding a New Language

1. Create a new JSON file in `src/i18n/locales/`
2. Add translations
3. Import in `src/i18n/config.ts`

### Theming

Modify `src/constants/theme.ts` to change colors, typography, and spacing.

## Troubleshooting

### iOS Build Issues

```bash
# Clean iOS build
npx expo run:ios --no-build-cache

# Reset iOS simulator
xcrun simctl erase all
```

### Android Build Issues

```bash
# Clean Android build
npx expo run:android --no-build-cache

# Clear gradle cache
cd android && ./gradlew clean
```

### Metro Bundler Issues

```bash
# Reset cache
npx expo start --clear
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see LICENSE file for details
