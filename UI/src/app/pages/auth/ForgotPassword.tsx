import React, { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { ArrowLeft } from 'lucide-react';
import { api } from '../../lib/api';
import { toast } from 'sonner';
import { validateEmail } from '../../lib/validation';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [resetTokenPreview, setResetTokenPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const emailError = email ? validateEmail(email) : null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (emailError) {
      toast.error(emailError);
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await api.auth.forgotPassword(email);
      setResetTokenPreview(response.resetTokenPreview ?? null);
      setSubmitted(true);
      toast.success('Solicitacao enviada.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel enviar a recuperacao.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl">Recuperar senha</CardTitle>
          <CardDescription>
            {submitted
              ? 'Enviamos um link de recuperação para seu e-mail'
              : 'Digite seu e-mail para receber as instruções'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!submitted ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={Boolean(emailError)}
                  required
                />
                {emailError ? <p className="text-xs text-destructive">{emailError}</p> : null}
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting || Boolean(emailError)}>
                Enviar link de recuperação
              </Button>
            </form>
          ) : (
            <div className="space-y-4">
              {resetTokenPreview ? (
                <div className="rounded-lg border p-3 text-sm">
                  <p className="text-muted-foreground mb-2">Token de teste gerado pelo backend:</p>
                  <p className="break-all font-mono">{resetTokenPreview}</p>
                </div>
              ) : null}
              <p className="text-sm text-muted-foreground">
                Verifique sua caixa de entrada e siga as instruções para redefinir sua senha.
              </p>
            </div>
          )}
          <div className="mt-4">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
            >
              <ArrowLeft className="size-4" />
              Voltar para login
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
