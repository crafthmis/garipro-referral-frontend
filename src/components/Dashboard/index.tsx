import React from 'react';
import type { LucideIcon } from 'lucide-react';
import NavigationLink from '@/components/NavigationLink';
import styles from './Dashboard.module.css';

export interface DashboardTile {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  /** Marks a page that is only a placeholder for now. */
  isComingSoon?: boolean;
}

interface DashboardTilesProps {
  heading: string;
  tiles: DashboardTile[];
}

/** A panel of link tiles, the dashboard's quick actions. */
const DashboardTiles: React.FC<DashboardTilesProps> = ({ heading, tiles }) => (
  <section className={styles.panel}>
    <h2 className={styles.panelTitle}>{heading}</h2>
    <div className={styles.tiles}>
      {tiles.map((tile) => {
        const Icon = tile.icon;
        return (
          <NavigationLink key={tile.href} href={tile.href} className={styles.tile}>
            <Icon className={styles.tileIcon} size={22} aria-hidden="true" />
            <div>
              <p className={styles.tileTitle}>
                {tile.title}
                {tile.isComingSoon && <span className={styles.soon}>Coming soon</span>}
              </p>
              <p className={styles.tileText}>{tile.description}</p>
            </div>
          </NavigationLink>
        );
      })}
    </div>
  </section>
);

export default DashboardTiles;
