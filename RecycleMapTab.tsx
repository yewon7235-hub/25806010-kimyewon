import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { TabType } from '../types';
import { recycleApi } from '../api/client';

interface Props {
  isPremium: boolean;
  onEarnPoints: (amount: number) => void;
  onSelectTab: (tab: TabType) => void;
}

const DAEJEON_SPOTS = [
  { id: 'spot-1', district: '유성구', name: '유성구 보건소', address: '대전광역시 유성구 박산로 177', lat: 36.3538, lng: 127.3286 },
  { id: 'spot-2', district: '유성구', name: '유성구청 폐의약품 수거함', address: '대전광역시 유성구 대학로 211', lat: 36.3626, lng: 127.3567 },
  { id: 'spot-3', district: '서구', name: '대전서구청 민원실 수거함', address: '대전광역시 서구 둔산서로 100', lat: 36.3551, lng: 127.3834 },
  { id: 'spot-4', district: '서구', name: '대전광역시청 1층 수거함', address: '대전광역시 서구 둔산로 100', lat: 36.3504, lng: 127.3848 },
  { id: 'spot-5', district: '중구', name: '대전중구청 종합민원실', address: '대전광역시 중구 중앙로 100', lat: 36.3257, lng: 127.4219 },
  { id: 'spot-6', district: '동구', name: '동구보건소 폐의약품 수거함', address: '대전광역시 동구 동구청로 147', lat: 36.3121, lng: 127.4542 },
  { id: 'spot-7', district: '대덕구', name: '대덕구청 수거함', address: '대전광역시 대덕구 대전로1033번길 20', lat: 36.3468, lng: 127.4157 },
  { id: 'spot-8', district: '유성구', name: '진잠 건강나눔센터', address: '대전광역시 유성구 진잠로 102번길 39', lat: 36.3008, lng: 127.3175 },
];

export const RecycleMapTab: React.FC<Props> = ({ isPremium, onEarnPoints }) => {
  const [district, setDistrict] = useState('전체');
  const [selectedId, setSelectedId] = useState('spot-1');
  const [verifying, setVerifying] = useState(false);
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInst = useRef<L.Map | null>(null);

  const districts = ['전체', '유성구', '서구', '중구', '동구', '대덕구'];
  const spots = district === '전체' ? DAEJEON_SPOTS : DAEJEON_SPOTS.filter((s) => s.district === district);

  useEffect(() => {
    if (!mapRef.current) return;
    if (mapInst.current) mapInst.current.remove();
    const spot = spots.find((s) => s.id === selectedId) || spots[0] || DAEJEON_SPOTS[0];
    const map = L.map(mapRef.current).setView([spot.lat, spot.lng], 13);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri',
    }).addTo(map);
    spots.forEach((s) => {
      const m = L.marker([s.lat, s.lng]).addTo(map).bindPopup(`<b>${s.name}</b><br/>${s.address}`);
      if (s.id === spot.id) m.openPopup();
    });
    mapInst.current = map;
    return () => {
      map.remove();
      mapInst.current = null;
    };
  }, [selectedId, district]);

  const handleVerify = async () => {
    setVerifying(true);
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000 });
      });
      const res = await recycleApi.earn({
        spotId: selectedId,
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      });
      onEarnPoints(res.earnedPoints ?? 100);
    } catch (err: any) {
      alert(err?.message || '수거함 반경 150m 이내에서 GPS 위치 권한을 허용한 뒤 시도해 주세요.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-bold text-base text-slate-900">대전 폐의약품 수거함 지도</h2>
          <p className="text-xs text-slate-500">수거함 반경 150m 이내에서 1일 1회 적립됩니다.</p>
        </div>
        <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[11px] font-bold">+{isPremium ? 200 : 100}P</span>
      </div>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {districts.map((d) => (
          <button
            key={d}
            onClick={() => setDistrict(d)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 border transition ${
              district === d ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      <div className="bg-white p-2 rounded-3xl border border-slate-200 card-pro">
        <div ref={mapRef} style={{ height: 250, width: '100%', borderRadius: '1.15rem' }} />
      </div>

      <button
        onClick={handleVerify}
        disabled={verifying}
        className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-bold text-sm shadow-sm transition flex items-center justify-center gap-2"
      >
        <i className="fa-solid fa-recycle" />
        {verifying ? '위치 확인 중...' : `수거함 GPS 인증하고 ${isPremium ? '200P' : '100P'} 적립`}
      </button>

      {/* Proper Disposal Guide */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 text-xs space-y-1.5">
        <div className="font-bold text-emerald-400"><i className="fa-solid fa-circle-info mr-1.5" />폐의약품 올바른 분리배출 방법</div>
        <p className="text-slate-300 leading-relaxed">• <strong>알약:</strong> 종이·비닐 포장을 제거하고 알약만 모아 배출<br />• <strong>물약·시럽:</strong> 한 병에 모으거나 새지 않게 마개를 닫아 배출<br />• <strong>연고·안약:</strong> 마개를 닫은 상태로 용기째 배출</p>
      </div>

      <div className="space-y-2">
        {spots.map((s) => (
          <button
            key={s.id}
            onClick={() => setSelectedId(s.id)}
            className={`w-full text-left bg-white rounded-2xl p-3.5 border transition ${
              selectedId === s.id ? 'border-emerald-500 ring-1 ring-emerald-500' : 'border-slate-100'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900">{s.name}</span>
              <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[10px] font-semibold">{s.district}</span>
            </div>
            <div className="text-xs text-slate-500 mt-0.5">{s.address}</div>
          </button>
        ))}
      </div>
    </div>
  );
};
