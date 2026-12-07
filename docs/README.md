# Media Library Docs

Last updated: 2026-12-07

현재 구현과 운영 문서는 `docs/`에서 관리합니다. 루트 [README](../README.md)는 저장소 진입 안내이며, 버전별 배포 내용은 현재 소스 설명과 구분합니다.

## 읽기 순서

1. [Current Status](current-status.md): 현재 완료 범위·기능·최신 구현 검증
2. [Next Task](next-task.md)와 [Roadmap](roadmap.md): 착수 상태와 후속 방향. 확장 작업은 [미디어 라이브러리 확장 계획](media-library-expansion.md)의 합의 명세·체크리스트도 확인
3. [AI Workflow](AI_WORKFLOW.md)와 [Doc Style Guide](doc-style-guide.md): 작업·문서 운영 기준
4. 작업에 필요한 구조·실행·릴리즈 문서. 제품군 설계는 [제품화 방향](productization.md)과 [로컬 연동 설계](local-media-architecture.md) 참고
5. 결정·변경 이력과 미착수 후보

## 문서별 역할

| 문서 | 관리 내용 |
| --- | --- |
| [Current Status](current-status.md) | 현재 구현 사실과 날짜를 붙인 최신 검증 결과 |
| [Next Task](next-task.md) | 즉시 착수 상태와 별도 요청 시 진행할 순서 |
| [Roadmap](roadmap.md) | 완료 기준·후속 방향·유지 기준 |
| [Backlog](backlog.md) | 아직 착수하지 않은 후보 |
| [미디어 라이브러리 확장](media-library-expansion.md) | 합의한 신규 기능의 상세 명세·미완료 체크리스트·완료 기준 |
| [제품화 방향](productization.md) | 목표 플랫폼·역할·기술 스택·저장소 구성·개발 및 배포 환경 |
| [로컬 연동 설계](local-media-architecture.md) | 데스크톱과 클라이언트의 목표 구조·API·보안·데이터·재생 |
| [HEIC·RAW 성능 검토](media-decoder-performance.md) | 디코더 사전 실측 조건·결과·한계, 실제 앱 통합과 구분 |
| [Architecture](architecture.md) | 모듈 경계·주요 파일·DB·IPC·런타임 흐름 |
| [Setup](setup.md) | 의존성 설치·실행·검사·데이터 위치·오류 대응 |
| [Release And CI](release-ci.md) | Windows 패키징·실제 CI 검사 범위·배포·서명 |
| [툴팁 기준](tooltip-guidelines.md) | 공용 Tooltip의 표시·정렬·컨테이너 경계 |
| [ZIP 성능](zip-performance.md) | 보관 정책과 측정 당시 조건·결과·한계 |
| [Decisions](decisions.md) | 날짜별 정책·구조 결정 |
| [Changelog](changelog.md) | 날짜별 구현·안정화·문서 변경 이력 |
| [릴리즈 노트](release-notes/) | 태그별 배포 내용 |
| [AI Workflow](AI_WORKFLOW.md) | 세션 시작·작업·종료와 Git 실행 기준 |
| [Doc Style Guide](doc-style-guide.md) | 문서 작성 톤과 commit message 규칙 |

## 갱신 기준

- 현재 상태는 기능별로 기록하고 작업 경과는 Changelog에 남깁니다.
- 최신 테스트 건수·검증일은 Current Status에서 관리합니다. 과거 이력·성능 측정의 건수는 당시 결과로 보존합니다.
- 완료한 작업은 Next Task·Roadmap·Backlog의 예정 항목에서 제거합니다.
- 구조·명령 안내는 실제 파일·package script·워크플로를 기준으로 확인합니다.
- 릴리즈 노트에는 해당 버전 이후의 미배포 변경을 섞지 않습니다.
- 새 확장 요구사항은 상세 명세에 모으고 계획·구조 문서는 요약과 링크로 연결합니다. 예정 기능을 현재 구현처럼 기록하지 않습니다.
