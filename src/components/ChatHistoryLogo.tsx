import { Clock3, MessagesSquare } from "lucide-react";

const ChatHistoryLogo = ({ className = "h-10 w-10" }: { className?: string }) => (
  <span className={`relative grid shrink-0 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary shadow-card ${className}`} aria-hidden="true">
    <MessagesSquare className="h-[62%] w-[62%] stroke-[1.8]" />
    <span className="absolute -bottom-1 -right-1 grid h-[45%] w-[45%] place-items-center rounded-full border border-border bg-card shadow-card">
      <Clock3 className="h-[68%] w-[68%] stroke-[2]" />
    </span>
  </span>
);

export default ChatHistoryLogo;