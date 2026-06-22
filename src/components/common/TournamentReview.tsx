import type { Match } from '../../types/match';
import type { Player } from '../../types/player';
import type { Team } from '../../types/team';
import { winRate } from '../../utils/format';
import { PlayerBadge } from './PlayerBadge';

interface TeamStats {
  teamId: string;
  wins: number;
  losses: number;
  mvpCount: number;
}

interface TournamentReviewProps {
  matches: Match[];
  teams: Team[];
  players: Player[];
}

export function TournamentReview({ matches, teams, players }: TournamentReviewProps) {
  const completedMatches = matches.filter((match) => match.winner);
  if (completedMatches.length === 0) {
    return null;
  }

  const teamStatsMap = new Map<string, TeamStats>();
  const mvpPlayerMap = new Map<string, number>();

  teams.forEach((team) => {
    teamStatsMap.set(team.id, { teamId: team.id, wins: 0, losses: 0, mvpCount: 0 });
  });

  completedMatches.forEach((match) => {
    const statsA = teamStatsMap.get(match.teamA);
    const statsB = teamStatsMap.get(match.teamB);

    if (match.winner === match.teamA) {
      if (statsA) statsA.wins++;
      if (statsB) statsB.losses++;
    } else if (match.winner === match.teamB) {
      if (statsA) statsA.losses++;
      if (statsB) statsB.wins++;
    }

    if (match.mvp) {
      mvpPlayerMap.set(match.mvp, (mvpPlayerMap.get(match.mvp) || 0) + 1);
      const mvpPlayer = players.find((p) => p.id === match.mvp);
      if (mvpPlayer) {
        mvpPlayer.teams.forEach((teamId) => {
          const stats = teamStatsMap.get(teamId);
          if (stats && teams.some((t) => t.id === teamId)) {
            stats.mvpCount++;
          }
        });
      }
    }
  });

  const teamStats = Array.from(teamStatsMap.values())
    .filter((stats) => stats.wins + stats.losses > 0)
    .sort((a, b) => {
      const rateA = winRate(a.wins, a.losses);
      const rateB = winRate(b.wins, b.losses);
      if (rateB !== rateA) return rateB - rateA;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.mvpCount - a.mvpCount;
    });

  const mvpRanking = Array.from(mvpPlayerMap.entries())
    .map(([playerId, count]) => ({ player: players.find((p) => p.id === playerId), count }))
    .filter((item): item is { player: Player; count: number } => item.player !== undefined)
    .sort((a, b) => b.count - a.count);

  const getTeamById = (id: string) => teams.find((t) => t.id === id);

  return (
    <section className="panel">
      <h2>数据复盘</h2>
      <div className="section-head"><h3>战队排行</h3></div>
      <div className="table-list">
        <div className="table-row">
          <span style={{ minWidth: 200 }}>战队</span>
          <span>胜场</span>
          <span>负场</span>
          <span>胜率</span>
          <span>MVP次数</span>
        </div>
        {teamStats.map((stats, index) => {
          const team = getTeamById(stats.teamId);
          if (!team) return null;
          return (
            <div className="table-row" key={stats.teamId}>
              <span style={{ minWidth: 200, display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ color: 'var(--muted)', fontWeight: 700, width: 20 }}>#{index + 1}</span>
                <div className="team-card__mark" style={{ width: 32, height: 32, fontSize: 12 }}>{team.logo}</div>
                <strong>{team.name}</strong>
              </span>
              <span>{stats.wins}</span>
              <span>{stats.losses}</span>
              <span>{winRate(stats.wins, stats.losses)}%</span>
              <span>{stats.mvpCount}</span>
            </div>
          );
        })}
      </div>
      {mvpRanking.length > 0 && (
        <>
          <div className="section-head"><h3>MVP榜</h3></div>
          <div className="table-list">
            <div className="table-row">
              <span>玩家</span>
              <span>所属战队</span>
              <span>MVP次数</span>
            </div>
            {mvpRanking.map((item, index) => (
              <div className="table-row" key={item.player.id}>
                <span style={{ minWidth: 200, display: 'block' }}>
                  <PlayerBadge player={item.player} size="sm" />
                </span>
                <span>
                  {teams
                    .filter((t) => item.player.teams.includes(t.id))
                    .map((t) => t.name)
                    .join('、')}
                </span>
                <span>
                  <strong>{item.count}</strong>
                  {index === 0 && <span style={{ marginLeft: 8, color: 'var(--accent)' }}>★</span>}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
