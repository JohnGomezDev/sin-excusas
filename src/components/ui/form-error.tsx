import { Banner } from '@/components/ui/banner';

type FormErrorProps = {
  message?: string | null;
};

export function FormError({ message }: FormErrorProps) {
  if (!message) {
    return null;
  }

  return <Banner tone="error" message={message} />;
}
