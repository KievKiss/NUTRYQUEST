import * as React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from './input';
import { cn } from './utils';

type PasswordInputProps = React.ComponentProps<typeof Input> & {
  wrapperClassName?: string;
};

export function PasswordInput({
  className,
  wrapperClassName,
  ...props
}: PasswordInputProps) {
  const [isVisible, setIsVisible] = React.useState(false);

  return (
    <div className={cn('relative', wrapperClassName)}>
      <Input {...props} type={isVisible ? 'text' : 'password'} className={cn('pr-10', className)} />
      <button
        type="button"
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
        onClick={() => setIsVisible((current) => !current)}
        aria-label={isVisible ? 'Ocultar senha' : 'Mostrar senha'}
      >
        {isVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}
