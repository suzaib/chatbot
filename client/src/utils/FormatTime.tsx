export default function formatTimestamp(
  timestamp: string | number | Date
): string {

  const now = Date.now();

  //Handle Date objects separately
  const messageTime=timestamp instanceof Date? timestamp.getTime():new Date(timestamp).getTime();

  //Handle invalid dates
  if(!Number.isFinite(messageTime)) return "Invalid Date";

  const diff=now-messageTime;

  //We need absDiff to display timestamp for scheduled messages like In 5 minutes
  const absDiff=Math.abs(diff);

  //If the diff is negative, the message is scheduled for future
  const isFuture=diff<0;

  //Less than a minute
  if(absDiff<60000) return isFuture? "In a moment":"Just now";

  //Format the relative time with correct singular plural forms
  const formatRelative=(value:number,unit:string)=>{
    const result=`${value} ${unit} ${value===1 ? "":"s"}`;

    return isFuture? `In ${result}`:`${result} ago`
  }

  if (absDiff < 3600000) return formatRelative(Math.floor(absDiff / 60000),"minute");
  if (absDiff < 86400000) return formatRelative(Math.floor(absDiff/3600000), "hour");

  return formatRelative(Math.floor(absDiff/86400000), "day");
}