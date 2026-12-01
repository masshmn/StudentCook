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

    /** @return list<string> aujourd'hui et les $count - 1 jours suivants, AAAA-MM-JJ */
    public function daysFromToday(int $count): array
    {
        $today = new DateTimeImmutable('today');
        return $this->daysBetween($today, $today->modify('+' . ($count - 1) . ' days'));
    }

    /**
     * Semaine du lundi au dimanche contenant $date.
     *
     * @param string $date AAAA-MM-JJ déjà validée
     * @return array{start: string, end: string, days: list<string>} bornes incluses
     */
    public function week(string $date): array
    {
        $monday = $this->mondayOf($this->parse($date));

        $days = [];
        for ($offset = 0; $offset < self::DAYS_IN_WEEK; $offset++) {
            $days[] = $monday->modify("+{$offset} days")->format(self::DATE_FORMAT);
        }

        return ['start' => $days[0], 'end' => $days[self::DAYS_IN_WEEK - 1], 'days' => $days];
    }

    /**
     * Période affichée par une vue du planning (F3) et dates des boutons ◀ ▶.
     * `days` : les jours de la période, quelle que soit la vue. Vue mois seulement : `grid`, la grille du
     * calendrier, du lundi avant le 1er au dimanche après le dernier jour (28, 35 ou 42 cases).
     *
     * @param string $view day, week ou month, déjà validée
     * @param string $date AAAA-MM-JJ déjà validée
     * @return array{start: string, end: string, days: list<string>, grid?: list<string>, previous: string, next: string}
     */
    public function forView(string $view, string $date): array
    {
        if ($view === 'day') {
            return [
                'start' => $date,
                'end' => $date,
                'days' => [$date],
                'previous' => $this->shift($date, '-1 day'),
                'next' => $this->shift($date, '+1 day'),
            ];
        }

        if ($view === 'week') {
            $week = $this->week($date);
            return [
                ...$week,
                'previous' => $this->shift($week['start'], '-7 days'),
                'next' => $this->shift($week['start'], '+7 days'),
            ];
        }

        $month = $this->month($date);
        $first = $this->parse($month['start']);
        $last = $this->parse($month['end']);
        // Depuis le 1er : « +1 month » depuis un 31 sauterait un mois de 30 jours (31 janvier → 3 mars).
        return [
            ...$month,
            'days' => $this->daysBetween($first, $last),
            'grid' => $this->daysBetween($this->mondayOf($first), $this->mondayOf($last)->modify('+6 days')),
            'previous' => $this->shift($month['start'], '-1 month'),
            'next' => $this->shift($month['start'], '+1 month'),
        ];
    }

    /** @param string $modifier ex. « +7 days », appliqué à une date AAAA-MM-JJ */
    private function shift(string $date, string $modifier): string
    {
        return $this->parse($date)->modify($modifier)->format(self::DATE_FORMAT);
    }

    // « ! » remet l'heure à minuit : sans lui, l'heure courante s'ajouterait à la date.
    private function parse(string $date): DateTimeImmutable
    {
        return DateTimeImmutable::createFromFormat('!' . self::DATE_FORMAT, $date);
    }

    /**
     * Lundi de la semaine de $day, par le numéro du jour (N : 1 = lundi) plutôt que « monday this week »,
     * dont le sens le dimanche a changé selon les versions de PHP.
     */
    private function mondayOf(DateTimeImmutable $day): DateTimeImmutable
    {
        return $day->modify('-' . ((int) $day->format('N') - 1) . ' days');
    }

    /**
     * Calculé sur des objets date, jamais relus depuis du texte : en décembre 9999, la grille finit
     * en « 10000-01-02 », que le format Y-m-d (année sur 4 chiffres) ne sait pas relire.
     *
     * @return list<string> dates de $from à $to incluses
     */
    private function daysBetween(DateTimeImmutable $from, DateTimeImmutable $to): array
    {
        $days = [];
        for ($day = $from; $day <= $to; $day = $day->modify('+1 day')) {
            $days[] = $day->format(self::DATE_FORMAT);
        }
        return $days;
    }

    /**
     * Mois du 1er au dernier jour contenant $date. « t » donne le nombre de jours du mois
     * (28, 29, 30 ou 31, années bissextiles comprises) : la borne de fin n'est jamais supposée (CP1).
     *
     * @param string $date AAAA-MM-JJ déjà validée
     * @return array{start: string, end: string} bornes incluses
     */
    public function month(string $date): array
    {
        $day = $this->parse($date);

        return ['start' => $day->format('Y-m-01'), 'end' => $day->format('Y-m-t')];
    }
}
