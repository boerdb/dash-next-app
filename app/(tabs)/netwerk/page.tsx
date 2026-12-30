"use client";

import { AlertsCard } from "@/components/netwerk/AlertsCard";
import { DevicesCard } from "@/components/netwerk/DevicesCard";
import { InfraCard } from "@/components/netwerk/InfraCard";
import { InternetCard } from "@/components/netwerk/InternetCard";
import { NetHero } from "@/components/netwerk/NetHero";
import { PullToRefresh } from "@/components/shared/PullToRefresh";
import { Section } from "@/components/ui/section";
import { StatusPanel } from "@/components/ui/status-panel";
import { Skeleton } from "@/components/ui/skeleton";
import { refreshNetwerk, useNetStatus } from "@/lib/hooks/use-netwerk";

export default function NetwerkPage() {
  const { data, error, mutate } = useNetStatus();

  if (!data) {
    return error ? (
      <StatusPanel message={error.message} onRetry={() => void mutate()} />
    ) : (
      <Skeleton className="h-44 w-full" />
    );
  }
  if (!data.configured) {
    return (
      <StatusPanel
        title="Nog geen UniFi-sleutel"
        message="Zet UNIFI_API_KEY in .env.local op de server en herstart de app."
      />
    );
  }

  return (
    <PullToRefresh onRefresh={refreshNetwerk}>
      <div className="space-y-[var(--space-section)] pb-2">
        <NetHero data={data} />
        <Section title="Internet" subtitle="Kwaliteit van je lijn" accent="pink">
          <InternetCard />
        </Section>
        <Section title="Apparaten" subtitle="Tik voor naam en bewaking" accent="pink">
          <DevicesCard data={data} />
        </Section>
        <Section title="Meldingen" subtitle="Wat er gebeurde" accent="pink">
          <AlertsCard />
        </Section>
        <Section title="UniFi-apparatuur" subtitle="Wordt altijd bewaakt" accent="pink">
          <InfraCard devices={data.infra} />
        </Section>
      </div>
    </PullToRefresh>
  );
}
