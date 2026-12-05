import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { STUDENT_CLASSES } from "@/lib/studentClass";

export default function StudentClassFields({ studentClass, roll, onClassChange, onRollChange }: {
  studentClass: string; roll: string; onClassChange: (value: string) => void; onRollChange: (value: string) => void;
}) {
  return <>
    <div className="space-y-1.5"><label htmlFor="student-class" className="text-xs font-semibold text-muted-foreground">Class</label>
      <Select value={studentClass} onValueChange={onClassChange}><SelectTrigger id="student-class"><SelectValue placeholder="ক্লাস নির্বাচন করো" /></SelectTrigger>
        <SelectContent>{STUDENT_CLASSES.map((value) => <SelectItem key={value} value={String(value)}>Class {value}</SelectItem>)}</SelectContent>
      </Select>
    </div>
    <div className="space-y-1.5"><label htmlFor="student-roll" className="text-xs font-semibold text-muted-foreground">Roll</label>
      <Input id="student-roll" inputMode="numeric" value={roll} onChange={(event) => onRollChange(event.target.value)} placeholder="রোল নম্বর" />
    </div>
  </>;
}