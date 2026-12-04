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
  { id: 'spot-1', name: '유성구 보건소', address: '대전광역시 유성구 박산로 177', lat: 36.3538, lng: 127.3286 },
  { id: 'spot-2', name: '유성구청 폐의약품 수거함', address: '대전광역시 유성구 대학로 211', lat: 36.3626, lng: 127.3567 },
  { id: 'spot-3', name: '대전서구청 민원실 수거함', address: '대전광역시 서구 둔산서로 100', lat: 36.3551, lng: 127.3834 },
  { id: 'spot-4', name: '대전광역시청 1층 수거함', address: '대전광역시 서구 둔산로 100', lat: 36.3504, lng: 127.3848 },
  { id: 'spot-5', name: '대전중구청 종합민원실', address: '대전광역시 중구 중앙로 100', lat: 36.3257, lng: 127.4219 },
  { id: 'spot-6', name: '동구보건소 폐의약품 수거함', address: '대전광역시 동구 동구청로 147', lat: 36.3121, lng: 127.4542 },
  { id: 'spot-7', name: '대덕구청 수거함', address: '대전광역시 대덕구 대전로1033번길 20', lat: 36.3468, lng: 127.4157 },
  { id: 'spot-8', name: '진잠 건강나눔센터', address: '대전광역시 유성구 진잠로 102번길 39', lat: 36.3008, lng: 127.3175 },
];

export const RecycleMapTab: React.FC<Props> = ({ isPremium, onEarnPoints }) => {
  const [selectedId, setSelectedId] = useState('spot-1');
  const [verifying, setVerifying] = useState(false);
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInst = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;
    if (mapInst.current) {
      mapInst.current.remove();
    }
    const spot = DAEJEON_SPOTS.find((s) => s.id === selectedId) || DAEJEON_SPOTS[0];
    const map = L.map(mapRef.current).setView([spot.lat, spot.lng], 13);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri',
    }).addTo(map);
    DAEJEON_SPOTS.forEach((s) => {
      const m = L.marker([s.lat, s.lng]).addTo(map).bindPopup(`<b>${s.name}</b><br/>${s.address}`);
      if (s.id === selectedId) m.openPopup();
    });
    mapInst.current = map;
    return () => {
      map.remove();
      mapInst.current = null;
    };
  }, [selectedId]);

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
      alert(err?.message || '수거함 근처에서 GPS 위치 권한을 허용한 뒤 다시 시도해 주세요.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-bold text-base">대전 폐의약품 수거함 지도</h2>
        <p className="text-xs text-slate-500">수거함 반경 150m 이내에서 1일 1회 적립 가능합니다.</p>
      </div>

      <div className="bg-white p-2 rounded-3xl border border-slate-200">
        <div ref={mapRef} style={{ height: 260, width: '100%', borderRadius: '1rem' }} />
      </div>

      <button
        onClick={handleVerify}
        disabled={verifying}
        className="w-full py-3.5 bg-emerald-500 text-white rounded-2xl font-bold text-sm"
      >
        {verifying ? '위치 확인 중...' : `수거함 GPS 인증하고 ${isPremium ? '200P' : '100P'} 적립`}
      </button>

      <div className="space-y-2">
        {DAEJEON_SPOTS.map((s) => (
          <button
            key={s.id}
            onClick={() => setSelectedId(s.id)}
            className={`w-full text-left bg-white rounded-2xl p-3.5 border ${
              selectedId === s.id ? 'border-emerald-500 ring-1 ring-emerald-500' : 'border-slate-100'
            }`}
          >
            <div className="font-bold text-sm">{s.name}</div>
            <div className="text-xs text-slate-500 mt-0.5">{s.address}</div>
          </button>
        ))}
      </div>
    </div>
  );
};
