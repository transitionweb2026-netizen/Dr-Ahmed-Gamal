"use client";

import { useCallback } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Icon } from "@/components/Icon";
import { ProcedureModal } from "@/components/ProcedureModal";
import { useUrlModal } from "@/lib/useUrlModal";
import type { Procedure } from "@/types/content";

export function AboutProcedures({ procedures, image }: { procedures: Procedure[]; image: string }) {
  const locale = useLocale() as "en" | "ar";
  const t = useTranslations("pages.about.procedures");
  const featured = procedures.filter((p) => p.featuredOnHome);
  const getHref = useCallback((p: Procedure) => `/${locale}/procedures/${p.slug}`, [locale]);
  const { selected, onCardClick, close, onCloseAutoFocus } = useUrlModal({
    items: featured,
    getHref,
    listingHref: `/${locale}/about`,
  });

  return (
    <section
      className="relative bg-brand-darker py-24"
      style={{
        backgroundImage: `linear-gradient(rgba(19, 19, 19, 0.85), rgba(19, 19, 19, 0.85)), url(${image})`,
        backgroundSize: "cover",
        backgroundPosition: "center center",
      }}
    >
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-16 text-center">
          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-brand-gold">
            {t("eyebrow")}
          </p>
          <h2 className="font-serif text-4xl text-brand-light">{t("heading")}</h2>
        </div>

        <div className="mb-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((procedure) => (
            <Link
              key={procedure.slug}
              href={`/procedures/${procedure.slug}`}
              prefetch={false}
              onClick={onCardClick(procedure)}
              className="group flex flex-col overflow-hidden rounded-2xl neon-card bg-[#231a11] text-center shadow-[0_25px_50px_-12px_rgba(0,0,0,0.8),0_0_15px_rgba(212,175,55,0.15)] transition-all duration-500 hover:-translate-y-3 hover:shadow-[0_35px_60px_-15px_rgba(0,0,0,0.9),0_0_30px_rgba(212,175,55,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-brand-darker"
            >
              <div className="relative h-48 w-full shrink-0 overflow-hidden">
                <Image
                  src={procedure.image}
                  alt={procedure.name[locale]}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-110"
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#231a11] to-transparent" />
              </div>

              <div className="relative z-10 -mt-6 flex flex-1 flex-col items-center px-6 pb-6">
                <span className="mb-4 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-brand-gold/30 bg-brand-darker text-brand-gold shadow-gold">
                  <Icon name={procedure.icon} className="h-6 w-6" />
                </span>
                <h3 className="mb-3 font-serif text-xl text-brand-light">{procedure.name[locale]}</h3>
                <p className="mb-6 flex-1 text-sm leading-relaxed text-brand-light/60">
                  {procedure.shortDescription[locale]}
                </p>
                <span className="mt-auto flex w-full justify-end text-brand-gold/50 transition-colors group-hover:text-brand-gold">
                  <Icon
                    name="arrow_forward"
                    className="h-5 w-5 rtl:rotate-180 transition-transform duration-300 group-hover:translate-x-1 rtl:group-hover:-translate-x-1"
                  />
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="text-center">
          <Link
            href="/procedures"
            className="inline-flex items-center border-b border-brand-gold pb-1 text-sm font-bold uppercase tracking-widest text-brand-gold transition-colors duration-300 hover:text-white"
          >
            {t("viewAllCta")}
          </Link>
        </div>
      </div>

      <ProcedureModal procedure={selected} onClose={close} onCloseAutoFocus={onCloseAutoFocus} />
    </section>
  );
}
