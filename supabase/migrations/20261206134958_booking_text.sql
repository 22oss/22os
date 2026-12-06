-- 매장별 예약 문구. 비어 있으면 업종의 기본 문구를 쓴다.
-- slot_label: 자리 단계 이름, menu_label: 메뉴 단계 이름, schedule_notice: 일정 단계 아래 안내문,
-- agree_items: 예약하기 전에 손님이 모두 체크해야 하는 약속(3개까지).

alter table public.businesses
  add column slot_label text check (char_length(slot_label) <= 20),
  add column menu_label text check (char_length(menu_label) <= 20),
  add column schedule_notice text check (char_length(schedule_notice) <= 200),
  add column agree_items text[] not null default '{}' check (cardinality(agree_items) <= 3);

update public.businesses set
  slot_label = '교감존·좌석',
  menu_label = '입장권·먹이',
  schedule_notice = '줄이 그어진 시간은 앵무새 아이들 낮잠(케어) 시간이거나 정원이 마감됐습니다. 강한 향수·핸드크림은 자제해 주세요.',
  agree_items = array[
    '강한 향수·핸드크림 자제 및 입실 전 손 소독 약속',
    '아이들을 손으로 꽉 잡지 않고 사장님 안내에 따라 안전하게 교감',
    '초등학생 이하 아동 동반 시 보호자 상시 옆에서 케어 약속'
  ]
where id = 'parrot';
