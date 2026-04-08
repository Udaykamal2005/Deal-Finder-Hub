import { useGetLeaderboard, getGetLeaderboardQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Trophy, Medal, Award, Star } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";

export default function Leaderboard() {
  const { user } = useAuth();
  const { data, isLoading } = useGetLeaderboard({}, {
    query: {
      queryKey: getGetLeaderboardQueryKey({})
    }
  });

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Trophy className="h-6 w-6 text-yellow-500" />;
      case 2: return <Medal className="h-6 w-6 text-gray-400" />;
      case 3: return <Medal className="h-6 w-6 text-amber-700" />;
      default: return <span className="font-bold text-gray-500 w-6 text-center">{rank}</span>;
    }
  };

  const getRankBg = (rank: number, isCurrentUser: boolean) => {
    if (isCurrentUser) return "bg-primary/5 border-primary/30 shadow-sm";
    if (rank === 1) return "bg-yellow-50/50 border-yellow-200/50";
    if (rank === 2) return "bg-gray-50 border-gray-200/50";
    if (rank === 3) return "bg-amber-50/30 border-amber-200/30";
    return "bg-white border-transparent border-b-gray-100";
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl space-y-8">
      <div className="text-center space-y-4 max-w-2xl mx-auto">
        <div className="mx-auto w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mb-4">
          <Trophy className="h-8 w-8 text-amber-500" />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900">Top Savers</h1>
        <p className="text-lg text-muted-foreground">
          Meet the community members who have contributed the most deals. Upload coupons to earn points and climb the ranks!
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        <div className="grid grid-cols-12 gap-4 p-4 border-b bg-muted/30 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          <div className="col-span-2 md:col-span-1 text-center">Rank</div>
          <div className="col-span-6 md:col-span-5">Saver</div>
          <div className="col-span-4 md:col-span-3 text-right md:text-left">Points</div>
          <div className="hidden md:block md:col-span-3">Badges</div>
        </div>

        <div className="divide-y divide-gray-100/50">
          {isLoading ? (
            Array(5).fill(0).map((_, i) => (
              <div key={i} className="p-4 grid grid-cols-12 gap-4 items-center">
                <Skeleton className="col-span-2 md:col-span-1 h-6 w-6 mx-auto rounded-full" />
                <Skeleton className="col-span-6 md:col-span-5 h-6 rounded" />
                <Skeleton className="col-span-4 md:col-span-3 h-6 rounded" />
                <Skeleton className="hidden md:block md:col-span-3 h-6 rounded" />
              </div>
            ))
          ) : data?.leaderboard && data.leaderboard.length > 0 ? (
            data.leaderboard.map((entry) => {
              const isCurrentUser = user?.id === entry.id;
              
              return (
                <div 
                  key={entry.id} 
                  className={`p-4 grid grid-cols-12 gap-4 items-center transition-colors hover:bg-gray-50/50 ${getRankBg(entry.rank, isCurrentUser)}`}
                >
                  <div className="col-span-2 md:col-span-1 flex justify-center">
                    {getRankIcon(entry.rank)}
                  </div>
                  
                  <div className="col-span-6 md:col-span-5 flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white ${isCurrentUser ? 'bg-primary' : 'bg-gray-800'}`}>
                      {entry.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="font-medium text-gray-900 truncate flex items-center gap-2">
                      {entry.name}
                      {isCurrentUser && <Badge variant="default" className="text-[10px] h-5 px-1.5 ml-1">You</Badge>}
                    </div>
                  </div>
                  
                  <div className="col-span-4 md:col-span-3 flex items-center justify-end md:justify-start gap-1 font-bold text-lg">
                    <Star className="h-4 w-4 text-primary fill-primary/20" />
                    {entry.points}
                  </div>
                  
                  <div className="hidden md:flex md:col-span-3 items-center gap-1 flex-wrap">
                    {entry.badges && entry.badges.length > 0 ? (
                      entry.badges.map(b => (
                        <span key={b} className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full font-bold border border-amber-200">
                          {b}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-gray-400 font-medium">No badges</span>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              No top savers yet. Be the first!
            </div>
          )}
        </div>
      </div>
      
      {data?.currentUserRank && user && (
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-primary text-white w-10 h-10 rounded-full flex items-center justify-center font-bold">
              {data.currentUserRank}
            </div>
            <div>
              <p className="font-semibold text-gray-900">Your Current Rank</p>
              <p className="text-sm text-muted-foreground">Keep sharing deals to climb up!</p>
            </div>
          </div>
          <div className="font-bold text-2xl text-primary flex items-center gap-1">
            {user.points} <Star className="h-5 w-5 fill-primary/20" />
          </div>
        </div>
      )}
    </div>
  );
}

// Inline badge component since we don't have it imported here
function Badge({ children, variant = "default", className = "" }: { children: React.ReactNode, variant?: string, className?: string }) {
  const base = "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2";
  const variants: Record<string, string> = {
    default: "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
  };
  return <div className={`${base} ${variants[variant] || variants.default} ${className}`}>{children}</div>;
}
