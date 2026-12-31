import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { SubscriptionPlans } from '@/components/subscription-plans';
import { homeProducts } from '@/lib/home';
import { getCategories } from '@/lib/products';
import '@/components/home/home.css';

export const revalidate = 60;

export default async function SubscriptionPage() {
  const { plus, scripts } = await homeProducts(await getCategories());
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="home flex-1"><SubscriptionPlans plus={plus} scripts={scripts} /></main>
      <Footer />
    </div>
  );
}
