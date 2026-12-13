'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TransferReceipt } from '@/components/marketing/TransferReceipt';
import { Header } from '@/components/layout/Header';

export default function Home() {
  const paymentBrands = [
    { name: 'Visa', src: '/brands/visa.svg', width: 82, height: 28, className: 'h-7 w-auto' },
    { name: 'Mastercard', src: '/brands/mastercard.svg', width: 70, height: 28, className: 'h-8 w-auto' },
    { name: 'MTN MoMo', src: '/brands/mtn-momo.svg', width: 36, height: 36, className: 'h-9 w-9' },
    { name: 'Moov Money', src: '/brands/moov-africa.png', width: 104, height: 36, className: 'h-9 w-auto' },
    { name: 'FedaPay', src: '/brands/fedapay.svg', width: 108, height: 24, className: 'h-6 w-auto brightness-0 invert' },
  ];

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 route-grid opacity-35" />
      <div className="pointer-events-none absolute left-[58%] top-[-180px] h-[720px] w-[520px] rotate-[18deg] bg-accent/[0.07] blur-[150px]" />
      <Header />

      {/* ===== HERO ===== */}
      <section className="relative container mx-auto max-w-screen-2xl px-6 pb-20 pt-12 lg:pb-28 lg:pt-16">
        <div className="pointer-events-none absolute left-[calc(50%-8px)] top-0 hidden h-full w-px bg-gradient-to-b from-transparent via-accent/30 to-transparent lg:block" />
        <div className="grid items-center gap-14 lg:grid-cols-[1.04fr_0.96fr] lg:gap-12">
          <div>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="max-w-[700px] text-[44px] font-semibold leading-[0.94] tracking-[-0.065em] md:text-[66px] lg:text-[78px]"
            >
              <span className="block">50 € quittent</span>
              <span className="block text-muted-2">Paris.</span>
              <span className="block text-accent">31 850 XOF arrivent.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="mt-7 max-w-[500px] text-[15px] leading-relaxed text-muted"
            >
              Un corridor France–Bénin, dessiné pour aller droit au portefeuille.
              Payez par carte, livrez sur <span className="text-foreground">MTN MoMo</span> ou{' '}
              <span className="text-foreground">Moov Money</span>.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.3 }}
              className="mt-8 flex flex-col gap-3 sm:flex-row"
            >
              <Link href="/register">
                <Button size="lg" className="group min-w-48">
                  Ouvrir un transfert
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="secondary" size="lg">
                  Voir mes transferts
                </Button>
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.5 }}
              className="mt-10 grid max-w-[500px] grid-cols-3 border-y border-border"
            >
              {[
                { label: 'Frais', value: '2', unit: '%' },
                { label: 'Taux verrouillé', value: '650', unit: 'XOF/€' },
                { label: 'Arrivée', value: '45', unit: 'sec' },
              ].map((stat, index) => (
                <div
                  key={stat.label}
                  className={`py-4 ${index > 0 ? 'border-l border-border pl-4 md:pl-6' : 'pr-4'}`}
                >
                  <p className="mb-2 font-mono text-[9px] uppercase tracking-[0.15em] text-muted-2">{stat.label}</p>
                  <p className="font-mono text-[20px] font-bold leading-none tracking-tight text-foreground md:text-[24px]">
                    {stat.value}
                    <span className="ml-1 text-[10px] font-medium text-muted-2">{stat.unit}</span>
                  </p>
                </div>
              ))}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.2 }}
            className="relative mx-auto w-full max-w-[520px] lg:max-w-none"
          >
            <TransferReceipt />
          </motion.div>
        </div>
      </section>

      {/* ===== PAYMENT NETWORK ===== */}
      <section className="relative overflow-hidden border-y border-border bg-[#090a0e]">
        <div className="container mx-auto px-6">
          <div className="grid min-h-20 grid-cols-2 items-center gap-5 py-5 md:grid-cols-5 md:gap-3">
            {paymentBrands.map((brand) => (
              <div key={brand.name} className="flex h-10 items-center justify-center opacity-75 grayscale transition duration-300 hover:opacity-100 hover:grayscale-0">
                <Image
                  src={brand.src}
                  alt={brand.name}
                  width={brand.width}
                  height={brand.height}
                  className={brand.className}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== PRODUCT ===== */}
      <section id="features" className="relative container mx-auto max-w-screen-2xl px-6 py-24 lg:py-28">
        <div className="mb-12 grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-end">
          <div>
            <p className="mb-4 font-mono text-[9px] uppercase tracking-[0.22em] text-accent">Le corridor</p>
            <h2 className="max-w-xl text-[40px] font-semibold leading-[1.02] tracking-[-0.055em] md:text-[56px]">
              Une ligne directe.<br />Sans détour coûteux.
            </h2>
          </div>
          <div className="max-w-lg lg:justify-self-end">
            <p className="text-[15px] leading-relaxed text-muted">
              Chaque opération suit une preuve lisible : carte, taux, destination, livraison.
              Vous voyez exactement ce qui quitte l&apos;Europe et ce que le bénéficiaire reçoit au Bénin.
            </p>
          </div>
        </div>

        <div className="border-t border-border">
          {[
            {
              n: '01',
              title: 'Réception directe',
              desc: 'Le bénéficiaire reçoit sur MTN MoMo ou Moov Money, sans passer par un compte bancaire intermédiaire.',
              data: '45 s en moyenne',
            },
            {
              n: '02',
              title: 'Paiement traçable',
              desc: 'Chaque opération est vérifiée, horodatée et liée à une référence unique, du paiement jusqu’à la livraison.',
              data: 'Visa · Mastercard · 3D Secure',
            },
            {
              n: '03',
              title: 'Montant garanti',
              desc: 'Le taux est fixé avant validation. Le montant annoncé est celui que le destinataire recevra.',
              data: '650 FCFA/€ · Frais 2%',
            },
          ].map((f, i) => (
            <motion.div
              key={f.n}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="group grid gap-5 border-b border-border py-9 md:grid-cols-[70px_1fr_1fr] md:items-start md:gap-8"
            >
              <span className="font-mono text-[12px] text-muted-2 transition-colors group-hover:text-accent">
                {f.n}
              </span>
              <h3 className="text-[26px] font-semibold leading-tight tracking-[-0.035em] md:text-[32px]">
                {f.title}
              </h3>
              <div>
                <p className="text-[14px] leading-relaxed text-muted">{f.desc}</p>
                <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.12em] text-accent">
                  {f.data}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section id="how" className="relative border-t border-border py-28">
        <div className="container mx-auto max-w-screen-2xl px-6">
          <p className="mb-4 font-mono text-[9px] uppercase tracking-[0.22em] text-accent">Du départ à l&apos;arrivée</p>
          <h2 className="mb-14 max-w-3xl text-[40px] font-semibold leading-[1.02] tracking-[-0.055em] md:text-[56px]">
            Trois gestes.<br />Une arrivée certaine.
          </h2>

          <div className="grid overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3">
            {[
              {
                n: '01',
                title: 'Montant + bénéficiaire',
                desc: 'Saisissez 50 € minimum. Sélectionnez le bénéficiaire et son opérateur.',
                tag: '~20 secondes',
              },
              {
                n: '02',
                title: 'Paiement par carte',
                desc: 'Validez avec Visa ou Mastercard. FedaPay orchestre le paiement sécurisé.',
                tag: '~45 secondes',
              },
              {
                n: '03',
                title: 'Réception Mobile Money',
                desc: 'Le destinataire reçoit les XOF sur son portefeuille avec confirmation instantanée.',
                tag: '~30 secondes',
              },
            ].map((step) => (
              <div
                key={step.n}
                className="group bg-background p-8 transition-colors hover:bg-surface-1 md:p-10"
              >
                <div className="flex items-baseline justify-between mb-8">
                  <span className="font-mono text-[13px] text-muted-2">{step.n}</span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                    {step.tag}
                  </span>
                </div>
                <h3 className="text-xl font-semibold tracking-[-0.02em] mb-3">
                  {step.title}
                </h3>
                <p className="text-sm text-muted leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CTA FINAL ===== */}
      <section id="pricing" className="relative container mx-auto max-w-screen-2xl px-6 py-24">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="relative overflow-hidden border-y border-border bg-[#090a0e] px-0 py-14 md:py-16"
        >
          <div className="absolute inset-0 route-grid opacity-25" />
          <div className="absolute right-[-80px] top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full bg-accent/10 blur-[100px]" />

          <div className="relative max-w-3xl">
            <p className="mb-5 font-mono text-[9px] uppercase tracking-[0.22em] text-accent">Prochaine étape</p>
            <h2 className="text-[40px] font-semibold leading-[1.02] tracking-[-0.055em] md:text-[64px]">
              Envoyez. Recevez.<br />Fermez la boucle.
            </h2>
            <p className="mt-6 text-muted max-w-lg leading-relaxed">
              50 € minimum. Aucun frais d&apos;adhésion. Vous ne payez que le transfert,
              avec un tarif annoncé avant validation.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-3">
              <Link href="/register">
                <Button size="lg">
                  Créer mon compte
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="#how">
                <Button variant="secondary" size="lg">
                  Revoir les étapes
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </main>
  );
}