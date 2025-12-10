import { z as zod } from 'zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import { Card, Button, Divider, Typography } from '@mui/material';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import IconButton from '@mui/material/IconButton';
import LoadingButton from '@mui/lab/LoadingButton';
import InputAdornment from '@mui/material/InputAdornment';

import { useParams, useRouter } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';
import { paths } from 'src/routes/paths';

import { useBoolean } from 'src/hooks/use-boolean';

import { Iconify } from 'src/components/iconify';
import { Form, Field } from 'src/components/hook-form';

import { useAuthContext } from '../../hooks';
import { FormHead } from '../../components/form-head';
import { signInWithPassword } from '../../context/jwt';
import { Logo } from 'src/components/logo';
import { useSearchParamsV2, useSearchParamV3 } from 'src/routes/hooks/use-search-params';

// ----------------------------------------------------------------------

export type SignInSchemaType = zod.infer<typeof SignInSchema>;

export const SignInSchema = zod.object({
  email: zod
    .string()
    .min(1, { message: 'Email is required!' })
    .email({ message: 'Email must be a valid email address!' }),
  password: zod
    .string()
    .min(1, { message: 'Password is required!' })
    .min(6, { message: 'Password must be at least 6 characters!' }),
});

// ----------------------------------------------------------------------

export function JwtSignInView() {
  const router = useRouter();
  const queryParam = useSearchParamV3('returnTo');

  console.log('queryParam ==>', queryParam);
  const { checkUserSession } = useAuthContext();

  const [errorMsg, setErrorMsg] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);

  const password = useBoolean();

  const defaultValues = {
    email: '',
    password: '',
  };

  const methods = useForm<SignInSchemaType>({
    resolver: zodResolver(SignInSchema),
    defaultValues,
  });

  const {
    handleSubmit,
    formState: { isSubmitting },
  } = methods;

  // const onSubmit = handleSubmit(async (data) => {
  //   try {
  //     await signInWithPassword({ email: data.email, password: data.password });
  //     await checkUserSession?.();
  //     if (!queryParam) {
  //       router.push("/")
  //     }
  //     router.refresh();
  //   } catch (error) {
  //     console.error(error);
  //     setErrorMsg(typeof error === 'string' ? error : error.message);
  //   }
  // });

  const onSubmit = handleSubmit(async (data) => {
    try {
      await signInWithPassword({ email: data.email, password: data.password });
      await checkUserSession?.();

      const returnTo = queryParam || '/';
      console.log('🚀 [LOGIN] Login successful, redirecting to:', returnTo);

      // Force a full page redirect to ensure auth state is recognized
      window.location.href = returnTo;
    } catch (error) {
      console.error(error);
      setErrorMsg(typeof error === 'string' ? error : error.message);
    }
  });

  const handleGoogleLogin = async () => {
    try {
      setGoogleLoading(true);
      setErrorMsg('');

      const replitDomain = window.location.origin;
      const returnTo = queryParam || '/dashboard';

      const redirectUri = `${replitDomain}/auth/google/login-callback`;

      console.log('🚀 [returnTo] :', returnTo);
      console.log('🚀 [redirectUri] :', redirectUri);

      const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

      const scopes = [
        'https://www.googleapis.com/auth/userinfo.profile',
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/chat.spaces',
        'https://www.googleapis.com/auth/chat.spaces.create',
        'https://www.googleapis.com/auth/chat.messages',
        'https://www.googleapis.com/auth/chat.memberships',
        'https://www.googleapis.com/auth/chat.memberships.readonly',
        'https://www.googleapis.com/auth/chat.delete', // Required for deleting Chat Spaces
        'https://www.googleapis.com/auth/calendar',
        'https://www.googleapis.com/auth/calendar.events',
        'https://www.googleapis.com/auth/tasks',
        'https://www.googleapis.com/auth/drive',
        'https://www.googleapis.com/auth/drive.file',
        'https://www.googleapis.com/auth/contacts.readonly',
      ].join(' ');

      const state = JSON.stringify({ returnTo, type: 'login' });

      const authUrl =
        `https://accounts.google.com/o/oauth2/v2/auth?` +
        `client_id=${CLIENT_ID}&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `response_type=code&` +
        `scope=${encodeURIComponent(scopes)}&` +
        `access_type=offline&` +
        `prompt=consent&` +
        `state=${encodeURIComponent(state)}`;

      console.log('🚀 [authUrl] :', authUrl);

      window.location.href = authUrl;
    } catch (error) {
      console.error('Error initiating Google login:', error);
      setErrorMsg('Failed to initiate Google login');
      setGoogleLoading(false);
    }
  };

  const renderForm = (
    <Box gap={3} display="flex" flexDirection="column">
      <Field.Text name="email" label="Email address" InputLabelProps={{ shrink: true }} />

      <Box gap={1.5} display="flex" flexDirection="column">
        <Link
          component={RouterLink}
          href={paths.auth.jwt.forgotPassword}
          variant="body2"
          color="inherit"
          sx={{ alignSelf: 'flex-end' }}
        >
          Forgot password?
        </Link>

        <Field.Text
          name="password"
          label="Password"
          placeholder="6+ characters"
          type={password.value ? 'text' : 'password'}
          InputLabelProps={{ shrink: true }}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton onClick={password.onToggle} edge="end">
                  <Iconify icon={password.value ? 'solar:eye-bold' : 'solar:eye-closed-bold'} />
                </IconButton>
              </InputAdornment>
            ),
          }}
        />
      </Box>

      <LoadingButton
        fullWidth
        color="inherit"
        size="large"
        type="submit"
        variant="contained"
        loading={isSubmitting}
        loadingIndicator="Sign in..."
      >
        Sign in
      </LoadingButton>

      <Divider sx={{ my: 2 }}>
        <Typography variant="body2" sx={{ color: 'text.disabled' }}>
          OR
        </Typography>
      </Divider>

      <Button
        fullWidth
        size="large"
        variant="outlined"
        color="inherit"
        onClick={handleGoogleLogin}
        disabled={googleLoading || isSubmitting}
        startIcon={
          <Box
            component="img"
            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
            alt="Google"
            sx={{ width: 20, height: 20 }}
          />
        }
        sx={{
          borderColor: 'divider',
          '&:hover': {
            backgroundColor: 'action.hover',
          },
        }}
      >
        {googleLoading ? 'Redirecting to Google...' : 'Continue with Google'}
      </Button>

      <Box sx={{ textAlign: 'center' }}>
        <Link component={RouterLink} href={paths.auth.jwt.signUp} variant="body2" color="inherit">
          Don't have an account? Sign up
        </Link>
      </Box>
    </Box>
  );

  return (
    <Card
      sx={{
        padding: 2.5,
        boxShadow: (theme) =>
          theme.palette.mode === 'light' ? '0px 0px 30px -5px #dcdcdc' : 'none',
      }}
    >
      <Box sx={{ textAlign: 'center', mb: 2 }}>
        <Logo />
      </Box>
      <FormHead title="Sign in to your account" sx={{ textAlign: 'center' }} />
      {!!errorMsg && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {errorMsg}
        </Alert>
      )}

      <Form methods={methods} onSubmit={onSubmit}>
        {renderForm}
      </Form>
    </Card>
  );
}
