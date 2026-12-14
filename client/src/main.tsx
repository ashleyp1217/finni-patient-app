import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { ApiError } from './api';
import { App } from './App';
import { designTokens as tokens } from './designTokens';

// An expired session sends the provider back to login and drops cached patient data.
function onError(error: Error) {
  if (error instanceof ApiError && error.status === 401) {
    queryClient.setQueryData(['me'], null);
    queryClient.removeQueries({ queryKey: ['patients'] });
  }
}

const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError }),
  defaultOptions: { queries: { retry: false } },
});

const theme = createTheme({
  palette: {
    primary: { main: tokens.color.purple, dark: tokens.color.purpleDark, contrastText: '#fff' },
    secondary: { main: tokens.color.orange, dark: tokens.color.orangeDark, contrastText: '#fff' },
    background: { default: tokens.color.canvas, paper: tokens.color.paper },
    text: { primary: tokens.color.ink, secondary: tokens.color.muted },
    divider: tokens.color.line,
    success: { main: tokens.color.green },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"DM Sans", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h1: { fontFamily: 'Manrope, "DM Sans", sans-serif', fontWeight: 800, letterSpacing: '-0.04em' },
    h2: { fontFamily: 'Manrope, "DM Sans", sans-serif', fontWeight: 800, letterSpacing: '-0.03em' },
    h5: { fontFamily: 'Manrope, "DM Sans", sans-serif', fontWeight: 800, letterSpacing: '-0.03em' },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiCssBaseline: { styleOverrides: {
      ':root': {
        '--color-ink': tokens.color.ink,
        '--color-muted': tokens.color.muted,
        '--color-line': tokens.color.line,
        '--color-canvas': tokens.color.canvas,
        '--color-paper': tokens.color.paper,
        '--color-purple': tokens.color.purple,
        '--color-purple-dark': tokens.color.purpleDark,
        '--color-purple-soft': tokens.color.purpleSoft,
        '--color-orange': tokens.color.orange,
        '--color-orange-dark': tokens.color.orangeDark,
        '--color-orange-soft': tokens.color.orangeSoft,
        '--color-green': tokens.color.green,
        '--color-green-soft': tokens.color.greenSoft,
        '--color-gray-soft': tokens.color.graySoft,
        '--shadow-card': tokens.shadow,
      },
      body: { minHeight: '100vh' },
    } },
    MuiButton: { styleOverrides: { root: { borderRadius: 9, paddingInline: 16, minHeight: 42 } } },
    MuiPaper: { styleOverrides: { rounded: { border: '1px solid #eceaf0', boxShadow: tokens.shadow } } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 9 } } },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
);
