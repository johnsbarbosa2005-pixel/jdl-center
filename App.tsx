
import React, { useState, useEffect, useMemo } from 'react';
import { Appointment, StaffUser } from './types';
import { TrashIcon, ClockIcon } from './components/Icons';
import { AIChatAssistant } from './components/AIChatAssistant';

const VSU_DOMAIN = '@valdosta.edu';
const START_HOUR = 8;
const END_HOUR = 16;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

// Official VSU Logo Placeholder URL - matched to the "V State" banner image provided
const LOGO_URL = "https://upload.wikimedia.org/wikipedia/en/thumb/5/5e/Valdosta_State_Blazers_logo.svg/1200px-Valdosta_State_Blazers_logo.svg.png";

const App: React.FC = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isStaffPortal, setIsStaffPortal] = useState(false);
  const [staffUser, setStaffUser] = useState<StaffUser | null>(null);
  
  // Modals / Selection States
  const [showBookingModal, setShowBookingModal] = useState<{ date: string; time: string } | null>(null);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  
  // Form states
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [roomMessage, setRoomMessage] = useState('');
  const [isStaffBlockInput, setIsStaffBlockInput] = useState(false);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');

  // Login states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginName, setLoginName] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('vsu-room-appts');
    if (saved) setAppointments(JSON.parse(saved));
    
    const savedStaff = localStorage.getItem('vsu-staff-user');
    if (savedStaff) setStaffUser(JSON.parse(savedStaff));
  }, []);

  useEffect(() => {
    localStorage.setItem('vsu-room-appts', JSON.stringify(appointments));
  }, [appointments]);

  const handleStaffLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.toLowerCase().endsWith(VSU_DOMAIN)) {
      alert(`Access restricted to VSU Staff (${VSU_DOMAIN} email required).`);
      return;
    }
    const user = { email: loginEmail, name: loginName };
    setStaffUser(user);
    setIsStaffPortal(false);
    localStorage.setItem('vsu-staff-user', JSON.stringify(user));
  };

  const handleLogout = () => {
    setStaffUser(null);
    localStorage.removeItem('vsu-staff-user');
  };

  const submitBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStaffBlockInput && roomMessage.length < 10) {
      alert("Room reservation message must be at least 10 characters.");
      return;
    }

    const finalDate = editingAppointment ? editDate : showBookingModal?.date;
    const finalTime = editingAppointment ? editTime : showBookingModal?.time;

    if (finalDate && finalTime) {
      if (editingAppointment && (finalDate !== editingAppointment.date || finalTime !== editingAppointment.time)) {
        const conflict = appointments.find(a => a.date === finalDate && a.time === finalTime && a.id !== editingAppointment.id);
        if (conflict) {
          alert("This slot is already occupied. Please choose a different time.");
          return;
        }
      }

      const newAppt: Appointment = {
        id: editingAppointment?.id || Math.random().toString(36).substr(2, 9),
        name: isStaffBlockInput ? "VSU STAFF" : userName,
        email: isStaffBlockInput ? (staffUser?.email || "staff@valdosta.edu") : userEmail,
        date: finalDate,
        time: finalTime,
        roomMessage: isStaffBlockInput ? (roomMessage || "Reserved for Center Event / Maintenance") : roomMessage,
        status: 'occupied',
        isStaffBlock: isStaffBlockInput
      };

      if (editingAppointment) {
        setAppointments(appointments.map(a => a.id === editingAppointment.id ? newAppt : a));
      } else {
        setAppointments([...appointments, newAppt]);
      }
      
      setBookingSuccess(true);
      setTimeout(() => {
        setBookingSuccess(false);
        setShowBookingModal(null);
        setEditingAppointment(null);
        resetForm();
      }, 1500);
    }
  };

  const resetForm = () => {
    setUserName('');
    setUserEmail('');
    setRoomMessage('');
    setIsStaffBlockInput(false);
    setEditDate('');
    setEditTime('');
  };

  const deleteAppointment = (id: string) => {
    if (window.confirm("Are you sure you want to cancel this reservation?")) {
      setAppointments(appointments.filter(a => a.id !== id));
      setEditingAppointment(null);
      resetForm();
    }
  };

  const getAppointmentAt = (date: string, time: string) => {
    return appointments.find(a => a.date === date && a.time === time);
  };

  const weekDays = useMemo(() => {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(today.setDate(diff));
    
    return DAYS.map((name, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return { name, dateStr: d.toISOString().split('T')[0], displayDate: d.toLocaleDateString() };
    });
  }, []);

  const todayStr = new Date().toISOString().split('T')[0];

  const handleSlotClick = (dayStr: string, timeStr: string) => {
    const existing = getAppointmentAt(dayStr, timeStr);
    if (staffUser) {
      if (existing) {
        setEditingAppointment(existing);
        setUserName(existing.name);
        setUserEmail(existing.email);
        setRoomMessage(existing.roomMessage);
        setIsStaffBlockInput(!!existing.isStaffBlock);
        setEditDate(existing.date);
        setEditTime(existing.time);
      } else {
        setShowBookingModal({ date: dayStr, time: timeStr });
        setEditDate(dayStr);
        setEditTime(timeStr);
      }
    } else {
      if (!existing) {
        setShowBookingModal({ date: dayStr, time: timeStr });
      }
    }
  };

  const timeOptions = Array.from({ length: END_HOUR - START_HOUR + 1 }).map((_, i) => {
    const hour = START_HOUR + i;
    return `${hour < 10 ? '0' + hour : hour}:00`;
  });

  const goHome = () => {
    setIsStaffPortal(false);
    setShowBookingModal(null);
    setEditingAppointment(null);
  };

  return (
    <div className="min-h-screen bg-white text-vsuBlack">
      {/* Official VSU Header Architecture */}
      <header className="bg-[#FFFFFF] text-vsuBlack border-b-[1px] border-vsuBlack sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-2 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <button onClick={goHome} className="block hover:opacity-80 transition-opacity flex items-center gap-4">
              <img 
                src={LOGO_URL} 
                alt="Valdosta State University Logo" 
                className="h-[50px] w-auto object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "https://placehold.co/100x50/CC0000/FFFFFF?text=VSU";
                }}
              />
              <div className="flex items-center gap-2">
                <span className="text-sm font-black uppercase tracking-tight border-l-2 border-slate-200 pl-4 hidden sm:inline-block">
                  JDL Entrepreneurship Center
                </span>
                {staffUser && (
                  <span className="bg-vsuRed text-white px-3 py-1 text-[10px] font-black uppercase tracking-widest ml-2 rounded shadow-sm">
                    ADMIN: JDL CENTER
                  </span>
                )}
              </div>
            </button>
          </div>
          
          <div className="flex gap-4 items-center">
            {!staffUser ? (
              <button 
                onClick={() => setIsStaffPortal(!isStaffPortal)}
                className={`px-6 py-2 border-2 border-vsuBlack font-black transition-all uppercase text-xs ${isStaffPortal ? 'bg-vsuBlack text-white' : 'hover:bg-vsuBlack hover:text-white'}`}
              >
                {isStaffPortal ? 'Public View' : 'Staff Login'}
              </button>
            ) : (
              <div className="flex items-center gap-4">
                <div className="text-right hidden sm:block">
                  <p className="text-[10px] font-black uppercase text-slate-400">Authenticated Staff</p>
                  <p className="text-xs font-bold">{staffUser.name}</p>
                </div>
                <button 
                  onClick={handleLogout}
                  className="px-6 py-2 bg-vsuRed text-white font-black hover:bg-red-800 transition-all uppercase text-xs shadow-md border-2 border-vsuRed"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-8">
        {isStaffPortal && !staffUser ? (
          <div className="max-w-md mx-auto mt-12 p-10 border-4 border-vsuBlack animate-in fade-in slide-in-from-bottom-4 shadow-2xl bg-white">
            <h2 className="text-2xl font-black mb-6 uppercase border-b-4 border-vsuRed pb-2">Staff Portal</h2>
            <p className="text-xs text-slate-500 mb-6 font-bold uppercase italic leading-tight">Valdosta State credentials required (@valdosta.edu)</p>
            <form onSubmit={handleStaffLogin} className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase mb-1 text-vsuBlack tracking-widest">Full Name</label>
                <input required type="text" value={loginName} onChange={e => setLoginName(e.target.value)} className="w-full border-2 border-vsuBlack p-3 focus:ring-2 focus:ring-vsuRed outline-none font-bold" placeholder="Staff Name"/>
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase mb-1 text-vsuBlack tracking-widest">Email Address</label>
                <input required type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} className="w-full border-2 border-vsuBlack p-3 focus:ring-2 focus:ring-vsuRed outline-none font-bold" placeholder="name@valdosta.edu"/>
              </div>
              <button className="w-full bg-vsuBlack text-white py-4 font-black uppercase hover:bg-vsuRed transition-colors shadow-lg mt-4 tracking-[0.2em]">Authorize Session</button>
            </form>
          </div>
        ) : (
          <div className="animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-4">
              <div>
                <h2 className="text-4xl font-black uppercase leading-tight tracking-tighter">
                  {staffUser ? 'Command Dashboard' : 'Room Availability'}
                </h2>
                <p className="text-vsuRed font-bold uppercase text-[10px] tracking-[0.3em] mt-1">
                  {staffUser ? 'Management Mode Enabled - Valdosta State University' : 'JDL Entrepreneurship Center Center - Valdosta State'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 bg-slate-50 p-3 border-l-4 border-vsuRed">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-vsuRed shadow-sm"></div>
                  <span className="text-[10px] font-black uppercase text-slate-600">Reserved (Staff)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-vsuBlack shadow-sm"></div>
                  <span className="text-[10px] font-black uppercase text-slate-600">Occupied</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 border-2 border-vsuRed bg-white"></div>
                  <span className="text-[10px] font-black uppercase text-slate-600">Open Slot</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-6 border-4 border-vsuBlack overflow-hidden shadow-2xl bg-vsuBlack">
              <div className="bg-vsuBlack text-white p-4 font-black uppercase text-[10px] tracking-widest flex items-center justify-center">Hour</div>
              {weekDays.map(day => (
                <div key={day.dateStr} className={`p-4 font-black uppercase text-xs flex flex-col items-center justify-center border-l-2 border-vsuBlack transition-colors ${day.dateStr === todayStr ? 'bg-vsuRed text-white' : 'bg-vsuBlack text-white'}`}>
                  <span>{day.name}</span>
                  <span className="text-[9px] opacity-70 mt-1">{day.displayDate}</span>
                </div>
              ))}

              {timeOptions.map((timeStr) => {
                const hourNum = parseInt(timeStr.split(':')[0]);
                const displayTime = `${hourNum > 12 ? hourNum - 12 : hourNum}:00 ${hourNum >= 12 ? 'PM' : 'AM'}`;
                
                return (
                  <React.Fragment key={timeStr}>
                    <div className="bg-white p-4 border-t-2 border-vsuBlack font-black text-center text-[10px] flex items-center justify-center uppercase">
                      {displayTime}
                    </div>
                    {weekDays.map(day => {
                      const appt = getAppointmentAt(day.dateStr, timeStr);
                      const isOccupied = !!appt;
                      
                      let cellClass = "border-t-2 border-l-2 border-vsuBlack h-24 p-2 transition-all flex flex-col items-center justify-center group relative cursor-pointer overflow-hidden";
                      
                      if (staffUser) {
                        if (appt?.isStaffBlock) cellClass += " bg-vsuRed text-white hover:bg-red-800";
                        else if (isOccupied) cellClass += " bg-vsuBlack text-white hover:bg-slate-800";
                        else cellClass += " bg-white border-2 border-vsuRed hover:bg-vsuRed hover:bg-opacity-10";
                      } else {
                        if (isOccupied) cellClass += " bg-slate-200 cursor-not-allowed pointer-events-none";
                        else cellClass += " bg-white hover:bg-vsuRed hover:bg-opacity-5";
                      }

                      return (
                        <div key={`${day.dateStr}-${timeStr}`} onClick={() => handleSlotClick(day.dateStr, timeStr)} className={cellClass}>
                          {isOccupied ? (
                            <div className="text-center w-full">
                              {staffUser ? (
                                <>
                                  <p className="text-[9px] font-black uppercase truncate mb-1 border-b border-white border-opacity-30 pb-1">{appt.name}</p>
                                  <p className="text-[8px] opacity-80 leading-tight line-clamp-2 italic">"{appt.roomMessage}"</p>
                                </>
                              ) : (
                                <span className="text-[10px] font-black uppercase text-slate-400 opacity-50">Reserved</span>
                              )}
                            </div>
                          ) : (
                            <div className="flex flex-col items-center">
                              <span className="opacity-0 group-hover:opacity-100 bg-vsuRed text-white px-3 py-1 text-[9px] font-black uppercase shadow-lg transform translate-y-2 group-hover:translate-y-0 transition-transform">Book Slot</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Footer Branding */}
      <footer className="max-w-7xl mx-auto px-4 py-12 border-t border-slate-100 text-center">
        <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Valdosta State University</p>
        <p className="text-xs text-slate-500 font-bold uppercase">JDL Entrepreneurship Center - Resource Management Portal</p>
      </footer>

      {(showBookingModal || editingAppointment) && (
        <div className="fixed inset-0 bg-vsuBlack bg-opacity-95 flex items-center justify-center z-[60] p-4 backdrop-blur-sm">
          <div className="bg-white w-full max-w-xl border-8 border-vsuRed p-8 animate-in zoom-in-95 duration-200 shadow-2xl">
            {bookingSuccess ? (
              <div className="text-center py-10 flex flex-col items-center">
                <div className="w-20 h-20 bg-vsuRed text-white flex items-center justify-center mb-6 text-4xl animate-bounce border-4 border-vsuBlack">✓</div>
                <h3 className="text-2xl font-black uppercase mb-2">Sync Completed</h3>
                <p className="text-slate-600 font-bold max-w-xs uppercase text-[10px] tracking-widest">Valdosta State Database Updated.</p>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-start mb-8 border-b-4 border-vsuBlack pb-4">
                  <div>
                    <h3 className="text-3xl font-black uppercase leading-none tracking-tighter">
                      {editingAppointment ? 'Modify Schedule' : 'Secure Time Slot'}
                    </h3>
                    <p className="text-vsuRed font-black mt-2 uppercase text-xs tracking-widest flex items-center gap-2">
                      {editingAppointment?.date || showBookingModal?.date} | {editingAppointment?.time || showBookingModal?.time}
                    </p>
                  </div>
                  <button onClick={() => { setShowBookingModal(null); setEditingAppointment(null); resetForm(); }} className="text-4xl font-light hover:text-vsuRed leading-none">×</button>
                </div>

                <form onSubmit={submitBooking} className="space-y-6">
                  {staffUser && (
                    <div className="flex items-center gap-3 bg-vsuRed bg-opacity-5 p-4 border-2 border-vsuRed">
                      <input 
                        type="checkbox" 
                        id="staffBlock" 
                        checked={isStaffBlockInput} 
                        onChange={e => setIsStaffBlockInput(e.target.checked)}
                        className="w-6 h-6 accent-vsuRed cursor-pointer"
                      />
                      <label htmlFor="staffBlock" className="text-xs font-black uppercase cursor-pointer text-vsuRed">Administrative Block-out (Overwrites Slot)</label>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {staffUser && editingAppointment && (
                      <>
                        <div>
                          <label className="block text-[10px] font-black uppercase mb-1 text-slate-500">Reschedule Date</label>
                          <input type="date" value={editDate} onChange={e => setEditDate(e.target.value)} className="w-full border-2 border-vsuBlack p-2 font-bold focus:border-vsuRed outline-none bg-slate-50"/>
                        </div>
                        <div>
                          <label className="block text-[10px] font-black uppercase mb-1 text-slate-500">Reschedule Time</label>
                          <select value={editTime} onChange={e => setEditTime(e.target.value)} className="w-full border-2 border-vsuBlack p-2 font-bold focus:border-vsuRed outline-none bg-slate-50">
                            {timeOptions.map(t => <option key={t} value={t}>{t}</option>)}
                          </select>
                        </div>
                      </>
                    )}
                  </div>

                  {!isStaffBlockInput && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-black uppercase mb-1 text-vsuBlack">User Full Name</label>
                        <input required type="text" value={userName} onChange={e => setUserName(e.target.value)} className="w-full border-2 border-vsuBlack p-3 font-bold focus:border-vsuRed outline-none" placeholder="Student/Staff Name"/>
                      </div>
                      <div>
                        <label className="block text-[10px] font-black uppercase mb-1 text-vsuBlack">University Email</label>
                        <input required type="email" value={userEmail} onChange={e => setUserEmail(e.target.value)} className="w-full border-2 border-vsuBlack p-3 font-bold focus:border-vsuRed outline-none" placeholder="user@valdosta.edu"/>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-black uppercase mb-1 text-vsuBlack">
                      {isStaffBlockInput ? 'Official Documentation / Reason' : 'Reservation Intent & Details'}
                    </label>
                    <textarea 
                      required={!isStaffBlockInput}
                      rows={4}
                      value={roomMessage}
                      onChange={e => setRoomMessage(e.target.value)}
                      className="w-full border-2 border-vsuBlack p-3 font-bold focus:border-vsuRed outline-none resize-none" 
                      placeholder={isStaffBlockInput ? "Internal documentation for forcing this slot closed..." : "e.g. Booking Room 102 for Blazers Startup pitch rehearsal."}
                    />
                    {!isStaffBlockInput && <p className="text-[9px] text-slate-400 mt-2 font-bold uppercase tracking-widest italic">Note: Professional request required (Min 10 characters).</p>}
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button className="flex-1 bg-vsuBlack text-white py-4 text-lg font-black uppercase hover:bg-vsuRed transition-all shadow-xl tracking-widest">
                      {editingAppointment ? 'Update Record' : 'Confirm Selection'}
                    </button>
                    {editingAppointment && staffUser && (
                      <button 
                        type="button"
                        onClick={() => deleteAppointment(editingAppointment.id)}
                        className="bg-vsuRed text-white px-6 hover:bg-vsuBlack transition-colors border-2 border-vsuRed"
                      >
                        <TrashIcon size={24} />
                      </button>
                    )}
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      <AIChatAssistant />
    </div>
  );
};

export default App;
