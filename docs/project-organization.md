# 작업 폴더와 사용자 지정 순서

작업은 한 폴더에만 속한다. 폴더를 삭제하면 작업은 미분류로 이동하며, 전체 목록의 순서는 바뀌지 않는다. 전체·미분류·각 폴더의 정렬 선택과 수동 순서는 계정별로 저장한다. 기존 계정은 미분류·최신순으로 시작한다.

카드 메뉴의 **순서 변경**은 검색·상태·종류 조건을 잠시 해제한다. 완료하면 현재 범위 전체의 순서를 저장하고, 취소하면 기존 조건으로 돌아간다. 목록 일부를 불러오지 못한 상태에서는 순서 편집을 제공하지 않는다. 새 작업과 다른 폴더에서 옮겨온 작업은 해당 범위의 수동 순서 맨 앞에 추가한다.

폴더에서 생성·현지화를 시작하면 URL의 `folder`를 최초 생성 요청의 `folderId`로 전달한다. 폴더 소속은 DB INSERT와 같은 트랜잭션으로 저장한다. 진행 중인 생성 작업이 이미 있으면 기존 제한대로 그 작업을 재개하며 폴더를 변경하지 않는다. 기존 작업을 여는 경로는 소속에 영향을 주지 않는다.

## API

- `GET /api/v1/library` → `{ version, folders: [{ id, name }], assignments: { ["종류:작업ID"]: folderId }, views: { [scope]: { sort, keys? } } }`
- `POST /api/v1/library` → 동일한 최신 스냅샷. 모든 요청에 `version`을 포함한다.
- 명령: `{ action: "create", name }`, `{ action: "rename", folderId, name }`, `{ action: "delete", folderId }`, `{ action: "move", key, folderId: UUID | null }`, `{ action: "view", scope, sort, keys? }`.
- `scope`는 `all`, `unfiled`, 폴더 UUID. `sort`는 `newest`, `oldest`, `name`, `custom`. `keys`는 `custom` 저장 시에만 전달한다.
- 오래된 버전은 `409 LIBRARY_CONFLICT`. 최신 상태를 불러오고 재편집하도록 안내한다. 일반 저장 실패는 편집 초안을 유지한다. 존재하지 않거나 타인 소유인 작업·폴더는 404다.
- 대시보드는 10초마다, 그 외 화면은 30초마다 정리 상태를 갱신한다. 창으로 돌아올 때도 갱신하며, 편집 초안은 갱신으로 덮어쓰지 않는다.

## 적용 순서

1. `supabase/migrations/20261231060000_project_library.sql`을 먼저 적용한다. 신규 메타데이터 테이블은 RLS를 켜고 RPC는 서비스 역할에만 허용한다. 기존 작업에는 nullable `folder_id`만 추가된다.
2. 백엔드를 배포해 `/library` API와 생성 요청의 `folderId` 처리를 활성화한다.
3. 프런트엔드를 배포한다. 기존 클라이언트도 `folderId` 없이 계속 작업을 만들 수 있다.

이번 구현 검증은 격리된 로컬 PostgreSQL과 Chrome의 로컬 API fixture로 수행한다. 운영 DB 마이그레이션과 실제 서비스 배포는 별도로 적용해야 한다.

## 검증 명령

프런트 개발 서버를 실행한 상태에서 `npm --prefix frontend run check:organization`을 실행한다. 기본 Chrome 경로는 macOS 설치 경로이며 `CHROME_PATH`로 지정할 수 있다. 두 브라우저 컨텍스트로 다른 기기 복원을 검사하고, 실제 생성 폼과 현지화 업로드를 통해 자동 분류 요청을 확인한다. 외부 계정·유료 작업 요청은 사용하지 않는다.

`npm --prefix backend test`는 API 인증·입력·충돌 처리를 검사한다. 로컬 PostgreSQL URL을 `LIBRARY_TEST_DATABASE_URL`로 지정하고 `npm --prefix backend run test:library-db`를 실행하면 별도 임시 DB를 만들고 실제 마이그레이션·소유권·동시 저장·삭제 트리거를 검증한 뒤 그 DB를 삭제한다. 이 명령에는 로컬 테스트 서버의 DB 생성 권한이 필요하며 원격 호스트는 거부한다.
