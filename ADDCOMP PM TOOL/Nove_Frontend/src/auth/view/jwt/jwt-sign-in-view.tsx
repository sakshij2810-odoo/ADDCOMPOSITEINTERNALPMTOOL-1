import { z as zod } from 'zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import Box from '@mui/material/Box';
import { Card } from '@mui/material';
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

  const onSubmit = handleSubmit(async (data) => {
    try {
      console.log('🔐 [SIGN-IN VIEW] Starting sign-in process');
      console.log('🔐 [SIGN-IN VIEW] Email:', data.email);
      console.log('🔐 [SIGN-IN VIEW] queryParam (returnTo):', queryParam);
      
      await signInWithPassword({ email: data.email, password: data.password });
      console.log('✅ [SIGN-IN VIEW] signInWithPassword completed successfully');
      
      await checkUserSession?.();
      console.log('✅ [SIGN-IN VIEW] checkUserSession completed successfully');
      
      if (!queryParam) {
        console.log('🔄 [SIGN-IN VIEW] No returnTo param, redirecting to "/"');
        router.push('/');
      } else {
        console.log('🔄 [SIGN-IN VIEW] Found returnTo param:', queryParam);
        router.push(queryParam);
      }
      
      console.log('🔄 [SIGN-IN VIEW] Calling router.refresh()');
      router.refresh();
      
      console.log('✅ [SIGN-IN VIEW] Sign-in process completed, waiting for navigation...');
    } catch (error) {
      console.error('❌ [SIGN-IN VIEW] Sign-in failed:', error);
      console.error('❌ [SIGN-IN VIEW] Error type:', typeof error);
      console.error('❌ [SIGN-IN VIEW] Error message:', error.message || error);
      setErrorMsg(typeof error === 'string' ? error : error.message);
    }
  });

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
