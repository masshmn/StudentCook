<?php

declare(strict_types=1);

namespace StudentCook\Domain\Services;

use DateTimeImmutable;

/**
 * Bornes des périodes du planning, toujours calculées côté serveur (SPEC F3).
 * Le fuseau Europe/Paris est fixé par bootstrap.php : « aujourd'hui » ne bascule pas à 1 h du matin.
 */
final class PeriodService
{
    private const DATE_FORMAT = 'Y-m-d';
    private const DAYS_IN_WEEK = 7;

    public function today(): string
    {
        return (new DateTimeImmutable('today'))->format(self::DATE_FORMAT);
    }

    /**
     * Semaine du lundi au dimanche contenant $date.
     * Calcul par le numéro du jour (N : 1 = lundi) plutôt que « monday this week », dont le sens
     * le dimanche a changé selon les versions de PHP.
     *
     * @param string $date AAAA-MM-JJ déjà validée
     * @return array{start: string, end: string, days: list<string>} bornes incluses
     */
    public function week(string $date): array
    {
        // « ! » remet l'heure à minuit : sans lui, l'heure courante s'ajouterait à la date.
        $day = DateTimeImmutable::createFromFormat('!' . self::DATE_FORMAT, $date);
        $monday = $day->modify('-' . ((int) $day->format('N') - 1) . ' days');

        $days = [];
        for ($offset = 0; $offset < self::DAYS_IN_WEEK; $offset++) {
            $days[] = $monday->modify("+{$offset} days")->format(self::DATE_FORMAT);
        }

        return ['start' => $days[0], 'end' => $days[self::DAYS_IN_WEEK - 1], 'days' => $days];
    }
}
