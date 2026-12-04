export interface RecycleSpot {
  spotId: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
}

export const RECYCLE_SPOTS: RecycleSpot[] = [
  { spotId: 'spot-1', name: '유성구 보건소', latitude: 36.3538, longitude: 127.3286, radius: 150 },
  { spotId: 'spot-2', name: '유성구청 폐의약품 수거함', latitude: 36.3626, longitude: 127.3567, radius: 150 },
  { spotId: 'spot-3', name: '대전서구청 민원실 수거함', latitude: 36.3551, longitude: 127.3834, radius: 150 },
  { spotId: 'spot-4', name: '대전광역시청 1층 수거함', latitude: 36.3504, longitude: 127.3848, radius: 150 },
  { spotId: 'spot-5', name: '대전중구청 종합민원실', latitude: 36.3257, longitude: 127.4219, radius: 150 },
  { spotId: 'spot-6', name: '동구보건소 폐의약품 수거함', latitude: 36.3121, longitude: 127.4542, radius: 150 },
  { spotId: 'spot-7', name: '대덕구청 수거함', latitude: 36.3468, longitude: 127.4157, radius: 150 },
  { spotId: 'spot-8', name: '진잠 건강나눔센터', latitude: 36.3008, longitude: 127.3175, radius: 150 },
];
