import { Test, TestingModule } from '@nestjs/testing';
import { CaseService } from './case.service';
import { DatabaseService } from '../../common/database/database.service';
import { AiClientService } from '../../common/ai-client/ai-client.service';
import { AuditService } from '../../common/audit/audit.service';
import {
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  BadGatewayException,
  ConflictException,
  GatewayTimeoutException,
  UnprocessableEntityException,
} from '@nestjs/common';

describe('CaseService', () => {
  let service: CaseService;

  const mockDbClient = {
    query: jest.fn(),
    release: jest.fn(),
  };

  const mockDbService = {
    getClient: jest.fn().mockResolvedValue(mockDbClient),
    query: jest.fn(),
  };

  const mockAiClientService = {
    generateCase: jest.fn(),
  };

  const mockAuditService = {
    record: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    mockDbClient.query.mockReset().mockResolvedValue({ rows: [] });
    mockDbService.query.mockReset();
    mockAiClientService.generateCase.mockReset();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CaseService,
        { provide: DatabaseService, useValue: mockDbService },
        { provide: AiClientService, useValue: mockAiClientService },
        { provide: AuditService, useValue: mockAuditService },
      ],
    }).compile();

    service = module.get<CaseService>(CaseService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateCase', () => {
    const CHUNK_1 = '11111111-1111-4111-8111-111111111111';

    it('should generate case, start tx, insert nodes and options, commit', async () => {
      mockAiClientService.generateCase.mockResolvedValue({
        title: 'Title',
        description: 'Desc',
        root_node_index: 0,
        source_chunks: [CHUNK_1],
        nodes: [
          {
            situation: 'Sit 1',
            options: [{ text: 'Opt 1', consequence: 'Cons 1', next_node_index: 1 }, { text: 'Opt 2', consequence: 'Cons 2', next_node_index: 1 }],
          },
          { situation: 'Outcome', options: [] },
        ],
      });

      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] }) // user check
        .mockResolvedValueOnce({ rows: [{ id: 'course-1' }] }) // course check
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 3, indexed_chunk_count: 3 }],
        }) // material check
        .mockResolvedValueOnce({ rows: [{ id: 'case-1', status: 'DRAFT', lecturer_id: 'lecturer-1' }] }) // getCaseById caseRes
        .mockResolvedValueOnce({ rows: [{ id: 'node-1', node_index: 0 }] }) // getCaseById nodesRes
        .mockResolvedValueOnce({ rows: [{ id: 'opt-1', node_id: 'node-1' }] }); // getCaseById optionsRes

      mockDbClient.query
        .mockResolvedValueOnce(undefined) // Phase A BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 'req-1' }] }) // Phase A INSERT case_generation_requests
        .mockResolvedValueOnce(undefined) // Phase A COMMIT
        .mockResolvedValueOnce(undefined) // Phase C BEGIN
        .mockResolvedValueOnce({ rows: [{ is_active: true }] }) // FOR SHARE re-check
        .mockResolvedValueOnce({ rows: [{ id: CHUNK_1 }] }); // source_chunks provenance verify

      const result = await service.generateCase('course-1', 'lecturer-1', { materialIds: ['m1'] });

      expect(mockDbClient.query).toHaveBeenCalledWith('BEGIN');
      expect(mockDbClient.query).toHaveBeenCalledWith(
        'SELECT is_active FROM courses WHERE id = $1 FOR SHARE',
        ['course-1'],
      );
      expect(mockDbClient.query).toHaveBeenCalledWith(expect.stringContaining('FROM document_chunks dc'), [[CHUNK_1], 'course-1', ['m1']]);
      expect(mockDbClient.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO cases'), expect.any(Array));
      expect(mockDbClient.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO case_nodes'), expect.any(Array));
      expect(mockDbClient.query).toHaveBeenCalledWith(expect.stringContaining('UPDATE cases SET root_node_id'), expect.any(Array));
      expect(mockDbClient.query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO case_options'), expect.any(Array));
      expect(mockDbClient.query).toHaveBeenCalledWith('COMMIT');
      expect(mockAuditService.record).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'CASE_GENERATED',
          meta: expect.objectContaining({ sourceChunksCount: 1, materialsCount: 1 }),
        }),
      );
    });
    it('BE-015: inserts every node before any option, so forward links satisfy the next_node_id foreign key', async () => {
      mockAiClientService.generateCase.mockResolvedValue({
        title: 'T',
        root_node_index: 0,
        source_chunks: [CHUNK_1],
        nodes: [
          { situation: 'Root', options: [{ text: 'a', consequence: 'c', next_node_index: 1 }, { text: 'b', consequence: 'c', next_node_index: 2 }] },
          { situation: 'Mid', options: [{ text: 'a', consequence: 'c', next_node_index: 2 }, { text: 'b', consequence: 'c', next_node_index: 2 }] },
          { situation: 'End', options: [] },
        ],
      });
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1' }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 2, indexed_chunk_count: 2 }],
        })
        .mockResolvedValueOnce({ rows: [{ id: 'case-1', status: 'DRAFT', lecturer_id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [] });
      mockDbClient.query
        .mockResolvedValueOnce(undefined) // Phase A BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 'req-1' }] }) // Phase A INSERT
        .mockResolvedValueOnce(undefined) // Phase A COMMIT
        .mockResolvedValueOnce(undefined) // Phase C BEGIN
        .mockResolvedValueOnce({ rows: [{ is_active: true }] })
        .mockResolvedValueOnce({ rows: [{ id: CHUNK_1 }] });

      await service.generateCase('course-1', 'lecturer-1', { materialIds: ['m1'] });

      const sql = mockDbClient.query.mock.calls.map(([text]: [string]) => String(text));
      const nodeInserts = sql.map((t, i) => (t.includes('INSERT INTO case_nodes') ? i : -1)).filter((i) => i >= 0);
      const optionInserts = sql.map((t, i) => (t.includes('INSERT INTO case_options') ? i : -1)).filter((i) => i >= 0);
      expect(nodeInserts).toHaveLength(3);
      expect(optionInserts).toHaveLength(4);
      expect(Math.max(...nodeInserts)).toBeLessThan(Math.min(...optionInserts));
    });

    it('rejects generation in an archived course with 409 before calling the AI service (C1-B)', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] }) // user check
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', lecturer_id: 'lecturer-1', is_active: false }] }); // course check

      await expect(
        service.generateCase('course-1', 'lecturer-1', { materialIds: ['m1'] }),
      ).rejects.toThrow(new ConflictException('Course is archived'));
      expect(mockDbService.query.mock.calls[1][0]).toContain('is_active');
      expect(mockAiClientService.generateCase).not.toHaveBeenCalled();
      expect(mockDbService.getClient).not.toHaveBeenCalled();
    });

    it('F-QG2-01: throws 404 when course does not exist and 403 ForbiddenException when course belongs to another lecturer', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [] });

      await expect(
        service.generateCase('missing-course', 'lecturer-1', { learningMode: 'REVIEW_STUDY', materialIds: ['m1'] }),
      ).rejects.toThrow(NotFoundException);

      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-2' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', lecturer_id: 'lecturer-owner-1', is_active: false }] });

      await expect(
        service.generateCase('course-1', 'lecturer-2', { learningMode: 'REVIEW_STUDY', materialIds: ['m1'] }),
      ).rejects.toThrow(new ForbiddenException('You do not own this course'));
      expect(mockAiClientService.generateCase).not.toHaveBeenCalled();
      expect(mockDbService.getClient).not.toHaveBeenCalled();
    });

    it('rolls back without inserting when the course is archived during AI generation (C1-B)', async () => {
      mockAiClientService.generateCase.mockResolvedValue({ title: 'T', root_node_index: 0, source_chunks: [CHUNK_1], nodes: [] });
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] }) // user check
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] }) // course check (active)
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 2, indexed_chunk_count: 2 }],
        }); // material check
      mockDbClient.query
        .mockResolvedValueOnce(undefined) // Phase A BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 'req-1' }] }) // Phase A INSERT
        .mockResolvedValueOnce(undefined) // Phase A COMMIT
        .mockResolvedValueOnce(undefined) // Phase C BEGIN
        .mockResolvedValueOnce({ rows: [{ is_active: false }] }); // archived meanwhile

      await expect(
        service.generateCase('course-1', 'lecturer-1', { materialIds: ['m1'] }),
      ).rejects.toThrow(new ConflictException('Course is archived'));
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('INSERT INTO cases'), expect.anything());
      expect(mockDbClient.release).toHaveBeenCalled();
    });

    it.each([
      ['out-of-bounds root_node_index', { title: 'T', root_node_index: 5, source_chunks: [CHUNK_1], nodes: [{ situation: 'S', options: [] }] }],
      ['negative root_node_index', { title: 'T', root_node_index: -1, source_chunks: [CHUNK_1], nodes: [{ situation: 'S', options: [] }] }],
      ['non-integer root_node_index', { title: 'T', root_node_index: 0.5, source_chunks: [CHUNK_1], nodes: [{ situation: 'S', options: [] }] }],
      ['null root_node_index', { title: 'T', root_node_index: null, source_chunks: [CHUNK_1], nodes: [{ situation: 'S', options: [] }] }],
      [
        'out-of-bounds option next_node_index',
        {
          title: 'T',
          root_node_index: 0,
          source_chunks: [CHUNK_1],
          nodes: [{ situation: 'S', options: [{ text: 'Opt', consequence: 'Cons', next_node_index: 9 }] }],
        },
      ],
      [
        'non-integer option next_node_index',
        {
          title: 'T',
          root_node_index: 0,
          source_chunks: [CHUNK_1],
          nodes: [{ situation: 'S', options: [{ text: 'Opt', consequence: 'Cons', next_node_index: 1.2 }] }],
        },
      ],
    ])('rejects %s with 502 BadGatewayException, rolls back and records failure audit (E)', async (_label, payload) => {
      mockAiClientService.generateCase.mockResolvedValue(payload);
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 2, indexed_chunk_count: 2 }],
        });
      mockDbClient.query
        .mockResolvedValueOnce(undefined) // Phase A BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 'req-1' }] }) // Phase A INSERT
        .mockResolvedValueOnce(undefined) // Phase A COMMIT
        .mockResolvedValueOnce(undefined) // Phase C BEGIN
        .mockResolvedValueOnce({ rows: [{ is_active: true }] }); // FOR SHARE

      await expect(
        service.generateCase('course-1', 'lecturer-1', { materialIds: ['m1'] }),
      ).rejects.toThrow(BadGatewayException);
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbClient.query).toHaveBeenLastCalledWith('ROLLBACK');
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('INSERT INTO cases'), expect.anything());
      expect(mockDbClient.release).toHaveBeenCalled();
      expect(mockAuditService.record).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'CASE_GENERATION_FAILED',
          outcome: 'ERROR',
          meta: expect.objectContaining({ errorCode: 'HTTP_502' }),
        }),
      );
    });

    it('DEC-01: rejects missing or foreign-course materials with 400 before calling AI service', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'other-course', processing_status: 'COMPLETED', chunk_count: 2, indexed_chunk_count: 2 }],
        });

      await expect(
        service.generateCase('course-1', 'lecturer-1', { materialIds: ['m1'] }),
      ).rejects.toThrow(BadRequestException);
      expect(mockAiClientService.generateCase).not.toHaveBeenCalled();
    });

    it.each(['PENDING', 'PROCESSING', 'FAILED'])(
      'DEC-01: rejects %s material with 409 before calling AI service',
      async (status) => {
        mockDbService.query
          .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
          .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
          .mockResolvedValueOnce({
            rows: [{ id: 'm1', course_id: 'course-1', processing_status: status, chunk_count: 0, indexed_chunk_count: 0 }],
          });

        await expect(
          service.generateCase('course-1', 'lecturer-1', { materialIds: ['m1'] }),
        ).rejects.toThrow(ConflictException);
        expect(mockAiClientService.generateCase).not.toHaveBeenCalled();
      },
    );

    it('DEC-01: rejects COMPLETED material with zero indexed chunks (422) before calling AI service', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 3, indexed_chunk_count: 0 }],
        });

      await expect(
        service.generateCase('course-1', 'lecturer-1', { materialIds: ['m1'] }),
      ).rejects.toThrow(UnprocessableEntityException);
      expect(mockAiClientService.generateCase).not.toHaveBeenCalled();
    });

    it('DEC-01: validates missing materials (400) and unready status (409) across mixed batches regardless of order', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 0, indexed_chunk_count: 0 }],
        });

      await expect(
        service.generateCase('course-1', 'lecturer-1', { materialIds: ['m1', 'missing-id'] }),
      ).rejects.toThrow(BadRequestException);

      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [
            { id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 0, indexed_chunk_count: 0 },
            { id: 'm2', course_id: 'course-1', processing_status: 'PROCESSING', chunk_count: 0, indexed_chunk_count: 0 },
          ],
        });

      await expect(
        service.generateCase('course-1', 'lecturer-1', { materialIds: ['m1', 'm2'] }),
      ).rejects.toThrow(ConflictException);
      expect(mockAiClientService.generateCase).not.toHaveBeenCalled();
    });

    it('DEC-01: rejects upstream response with empty or unauthorized source_chunks with 502 and rolls back before INSERT', async () => {
      const validNodes = [
        {
          situation: 'Root',
          options: [
            { text: 'A', consequence: 'ca', next_node_index: 1 },
            { text: 'B', consequence: 'cb', next_node_index: 1 },
          ],
        },
        { situation: 'End', options: [] },
      ];

      // 1) Empty source_chunks
      mockAiClientService.generateCase.mockResolvedValueOnce({
        title: 'No Evidence',
        root_node_index: 0,
        source_chunks: [],
        nodes: validNodes,
      });
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 2, indexed_chunk_count: 2 }],
        });
      mockDbClient.query
        .mockResolvedValueOnce(undefined) // Phase A BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 'req-1' }] }) // Phase A INSERT
        .mockResolvedValueOnce(undefined) // Phase A COMMIT
        .mockResolvedValueOnce(undefined) // Phase C BEGIN
        .mockResolvedValueOnce({ rows: [{ is_active: true }] }); // FOR SHARE

      await expect(
        service.generateCase('course-1', 'lecturer-1', { materialIds: ['m1'] }),
      ).rejects.toThrow(BadGatewayException);
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('INSERT INTO cases'), expect.anything());

      // 2) Foreign / unauthorized source_chunk UUID not found in selected course materials
      mockDbClient.query.mockReset().mockResolvedValue({ rows: [] });
      mockAiClientService.generateCase.mockResolvedValueOnce({
        title: 'Foreign Evidence',
        root_node_index: 0,
        source_chunks: [CHUNK_1],
        nodes: validNodes,
      });
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 2, indexed_chunk_count: 2 }],
        });
      mockDbClient.query
        .mockResolvedValueOnce(undefined) // Phase A BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 'req-1' }] }) // Phase A INSERT
        .mockResolvedValueOnce(undefined) // Phase A COMMIT
        .mockResolvedValueOnce(undefined) // Phase C BEGIN
        .mockResolvedValueOnce({ rows: [{ is_active: true }] }) // FOR SHARE
        .mockResolvedValueOnce({ rows: [] }); // 0 matching chunks in DB

      await expect(
        service.generateCase('course-1', 'lecturer-1', { materialIds: ['m1'] }),
      ).rejects.toThrow(BadGatewayException);
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('INSERT INTO cases'), expect.anything());
    });

    it('C7: generates a REVIEW_STUDY DRAFT case with root_node_id=NULL, zero case_nodes, context_text and problem_text', async () => {
      mockAiClientService.generateCase.mockResolvedValueOnce({
        title: 'Khủng hoảng thanh khoản ngân hàng',
        description: 'Phân tích quản trị rủi ro thanh khoản dựa trên học liệu.',
        context_text: 'Ngân hàng thương mại X ghi nhận tỷ lệ dự trữ thanh khoản giảm mạnh trong quý III.',
        problem_text: 'Hội đồng quản trị cần đánh giá các đánh đổi chiến lược nào để ổn định thanh khoản?',
        source_chunks: [CHUNK_1],
      });

      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 3, indexed_chunk_count: 3 }],
        })
        .mockResolvedValueOnce({
          rows: [{
            id: 'case-rev-1',
            status: 'DRAFT',
            learning_mode: 'REVIEW_STUDY',
            root_node_id: null,
            context_text: 'Ngân hàng thương mại X ghi nhận tỷ lệ dự trữ thanh khoản giảm mạnh trong quý III.',
            problem_text: 'Hội đồng quản trị cần đánh giá các đánh đổi chiến lược nào để ổn định thanh khoản?',
            lecturer_id: 'lecturer-1',
          }],
        })
        .mockResolvedValueOnce({ rows: [] }); // 0 case_nodes

      mockDbClient.query
        .mockResolvedValueOnce(undefined) // Phase A BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 'req-rev-1' }] }) // Phase A INSERT
        .mockResolvedValueOnce(undefined) // Phase A COMMIT
        .mockResolvedValueOnce(undefined) // Phase C BEGIN
        .mockResolvedValueOnce({ rows: [{ is_active: true }] }) // FOR SHARE
        .mockResolvedValueOnce({ rows: [{ id: CHUNK_1 }] }); // source_chunks verify

      const result = await service.generateCase('course-1', 'lecturer-1', {
        learningMode: 'REVIEW_STUDY',
        materialIds: ['m1'],
        topicHint: 'Rủi ro thanh khoản',
        idempotencyKey: 'studio-gen-review-001',
      });

      expect(mockAiClientService.generateCase).toHaveBeenCalledWith({
        material_ids: ['m1'],
        course_id: 'course-1',
        learning_mode: 'REVIEW_STUDY',
        topic_hint: 'Rủi ro thanh khoản',
        idempotency_key: 'studio-gen-review-001',
      });
      expect(result.status).toBe('DRAFT');
      expect(result.learning_mode).toBe('REVIEW_STUDY');
      expect(result.root_node_id).toBeNull();
      expect(result.nodes).toEqual([]);
      expect(mockDbClient.query).toHaveBeenCalledWith(
        expect.stringContaining("'DRAFT', 'REVIEW_STUDY', NULL"),
        expect.arrayContaining([
          'Khủng hoảng thanh khoản ngân hàng',
          'Phân tích quản trị rủi ro thanh khoản dựa trên học liệu.',
          'course-1',
          'lecturer-1',
        ]),
      );
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('INSERT INTO case_nodes'), expect.anything());
      expect(mockDbClient.query).toHaveBeenCalledWith(
        expect.stringContaining("SET status = 'COMPLETED'"),
        expect.arrayContaining(['req-rev-1']),
      );
    });

    it('C7: rejects AI REVIEW_STUDY response missing context_text or problem_text with 502 BadGatewayException', async () => {
      mockAiClientService.generateCase.mockResolvedValueOnce({
        title: 'Incomplete Review Case',
        context_text: '   ',
        problem_text: 'Valid open problem',
        source_chunks: [CHUNK_1],
      });
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 2, indexed_chunk_count: 2 }],
        });
      mockDbClient.query
        .mockResolvedValueOnce(undefined) // Phase A BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 'req-rev-bad' }] }) // Phase A INSERT
        .mockResolvedValueOnce(undefined) // Phase A COMMIT
        .mockResolvedValueOnce(undefined) // Phase C BEGIN
        .mockResolvedValueOnce({ rows: [{ is_active: true }] }); // FOR SHARE

      await expect(
        service.generateCase('course-1', 'lecturer-1', {
          learningMode: 'REVIEW_STUDY',
          materialIds: ['m1'],
          idempotencyKey: 'studio-gen-review-bad',
        }),
      ).rejects.toThrow(BadGatewayException);
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbService.query).toHaveBeenCalledWith(
        expect.stringContaining("SET status = 'FAILED'"),
        ['HTTP_502', 'req-rev-bad'],
      );
    });

    it('T1: replays existing DRAFT case when case_generation_requests row is COMPLETED with matching fingerprint', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 2, indexed_chunk_count: 2 }],
        })
        .mockResolvedValueOnce({
          rows: [{ id: 'case-existing-1', status: 'DRAFT', learning_mode: 'REVIEW_STUDY', lecturer_id: 'lecturer-1' }],
        })
        .mockResolvedValueOnce({ rows: [] });

      const expectedFingerprint = (service as any).computeGenerationFingerprint({
        courseId: 'course-1',
        learningMode: 'REVIEW_STUDY',
        materialIds: ['m1'],
        topicHint: 'Topic A',
        numNodes: null,
      });

      mockDbClient.query
        .mockResolvedValueOnce(undefined) // Phase A BEGIN
        .mockResolvedValueOnce({ rows: [] }) // INSERT ON CONFLICT DO NOTHING -> conflict
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'req-existing-1',
              course_id: 'course-1',
              learning_mode: 'REVIEW_STUDY',
              request_fingerprint: expectedFingerprint,
              status: 'COMPLETED',
              case_id: 'case-existing-1',
              is_expired: false,
              is_stale: false,
            },
          ],
        }) // SELECT ... FOR UPDATE
        .mockResolvedValueOnce({ rows: [{ id: 'case-existing-1' }] }) // verify case still exists
        .mockResolvedValueOnce(undefined); // COMMIT

      const replayed = await service.generateCase('course-1', 'lecturer-1', {
        learningMode: 'REVIEW_STUDY',
        materialIds: ['m1'],
        topicHint: 'Topic A',
        idempotencyKey: 'studio-gen-replay-001',
      });

      expect(replayed.id).toBe('case-existing-1');
      expect(mockAiClientService.generateCase).not.toHaveBeenCalled();
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('INSERT INTO cases'), expect.anything());
    });

    it('T1: rejects non-expired idempotency key reuse with different parameters (409 IDEMPOTENCY_PARAMETER_MISMATCH)', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 2, indexed_chunk_count: 2 }],
        });

      mockDbClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [] }) // ON CONFLICT DO NOTHING
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'req-mismatch',
              course_id: 'course-1',
              learning_mode: 'BRANCHING_STUDY',
              request_fingerprint: 'different-fingerprint-sha256',
              status: 'COMPLETED',
              case_id: 'case-1',
              is_expired: false,
              is_stale: false,
            },
          ],
        })
        .mockResolvedValueOnce(undefined); // COMMIT before throwing 409

      await expect(
        service.generateCase('course-1', 'lecturer-1', {
          learningMode: 'REVIEW_STUDY',
          materialIds: ['m1'],
          idempotencyKey: 'studio-gen-mismatch-01',
        }),
      ).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'IDEMPOTENCY_PARAMETER_MISMATCH' }),
      });
      expect(mockAiClientService.generateCase).not.toHaveBeenCalled();
    });

    it('T1: rejects active IN_PROGRESS (< 90s) idempotency key with 409 GENERATION_ALREADY_IN_PROGRESS', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 2, indexed_chunk_count: 2 }],
        });

      const expectedFingerprint = (service as any).computeGenerationFingerprint({
        courseId: 'course-1',
        learningMode: 'BRANCHING_STUDY',
        materialIds: ['m1'],
        topicHint: '',
        numNodes: null,
      });

      mockDbClient.query
        .mockResolvedValueOnce(undefined) // BEGIN
        .mockResolvedValueOnce({ rows: [] }) // ON CONFLICT
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'req-active',
              course_id: 'course-1',
              learning_mode: 'BRANCHING_STUDY',
              request_fingerprint: expectedFingerprint,
              status: 'IN_PROGRESS',
              case_id: null,
              is_expired: false,
              is_stale: false,
            },
          ],
        })
        .mockResolvedValueOnce(undefined); // COMMIT

      await expect(
        service.generateCase('course-1', 'lecturer-1', {
          materialIds: ['m1'],
          idempotencyKey: 'studio-gen-active-01',
        }),
      ).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'GENERATION_ALREADY_IN_PROGRESS' }),
      });
      expect(mockAiClientService.generateCase).not.toHaveBeenCalled();
    });

    it.each([
      ['FAILED row', { status: 'FAILED', case_id: null, is_expired: false, is_stale: false }],
      ['stale IN_PROGRESS (> 90s)', { status: 'IN_PROGRESS', case_id: null, is_expired: false, is_stale: true }],
      ['expired (> 24h) row even with old fingerprint', { status: 'COMPLETED', case_id: 'old', is_expired: true, is_stale: true, request_fingerprint: 'expired-fp' }],
    ])('T1: resets and retries safely for %s', async (_label, override) => {
      mockAiClientService.generateCase.mockResolvedValueOnce({
        title: 'Retried Review Case',
        description: 'Desc',
        context_text: 'Context after retry',
        problem_text: 'Problem after retry',
        source_chunks: [CHUNK_1],
      });

      const fp = (service as any).computeGenerationFingerprint({
        courseId: 'course-1',
        learningMode: 'REVIEW_STUDY',
        materialIds: ['m1'],
        topicHint: '',
        numNodes: null,
      });

      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 2, indexed_chunk_count: 2 }],
        })
        .mockResolvedValueOnce({
          rows: [{ id: 'case-retried', status: 'DRAFT', learning_mode: 'REVIEW_STUDY', lecturer_id: 'lecturer-1' }],
        })
        .mockResolvedValueOnce({ rows: [] });

      mockDbClient.query
        .mockResolvedValueOnce(undefined) // Phase A BEGIN
        .mockResolvedValueOnce({ rows: [] }) // ON CONFLICT DO NOTHING
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'req-retry-1',
              course_id: 'course-1',
              learning_mode: 'REVIEW_STUDY',
              request_fingerprint: fp,
              ...override,
            },
          ],
        }) // SELECT ... FOR UPDATE
        .mockResolvedValueOnce(undefined) // UPDATE reset to IN_PROGRESS
        .mockResolvedValueOnce(undefined) // Phase A COMMIT
        .mockResolvedValueOnce(undefined) // Phase C BEGIN
        .mockResolvedValueOnce({ rows: [{ is_active: true }] }) // FOR SHARE
        .mockResolvedValueOnce({ rows: [{ id: CHUNK_1 }] }); // verified chunks

      const res = await service.generateCase('course-1', 'lecturer-1', {
        learningMode: 'REVIEW_STUDY',
        materialIds: ['m1'],
        idempotencyKey: 'studio-gen-retry-001',
      });

      expect(res.id).toBe('case-retried');
      expect(mockAiClientService.generateCase).toHaveBeenCalledTimes(1);
    });

    it('T4/T5: marks case_generation_requests FAILED with HTTP_504 when AI service times out', async () => {
      mockAiClientService.generateCase.mockRejectedValueOnce(
        new GatewayTimeoutException('AI Case Generation timed out after 65000ms'),
      );
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 2, indexed_chunk_count: 2 }],
        })
        .mockResolvedValueOnce({ rows: [] }); // UPDATE case_generation_requests SET status = 'FAILED'

      mockDbClient.query
        .mockResolvedValueOnce(undefined) // Phase A BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 'req-timeout-1' }] }) // Phase A INSERT
        .mockResolvedValueOnce(undefined); // Phase A COMMIT

      await expect(
        service.generateCase('course-1', 'lecturer-1', {
          learningMode: 'REVIEW_STUDY',
          materialIds: ['m1'],
          idempotencyKey: 'studio-gen-timeout-01',
        }),
      ).rejects.toThrow(GatewayTimeoutException);

      expect(mockDbService.query).toHaveBeenCalledWith(
        expect.stringContaining("SET status = 'FAILED'"),
        ['HTTP_504', 'req-timeout-1'],
      );
    });
  });

  describe('updateCaseNode (BE-017, FND §5)', () => {
    const R = '00000000-0000-4000-8000-000000000001';
    const A = '00000000-0000-4000-8000-000000000002';
    const B = '00000000-0000-4000-8000-000000000003';
    const OPT1 = '00000000-0000-4000-8000-0000000000a1';
    const OPT2 = '00000000-0000-4000-8000-0000000000a2';

    // Tree: R -> (A, B); A and B are endings.
    function mockTree(caseRow: Record<string, unknown> = {}, opts: { usedCount?: number } = {}) {
      const sql: string[] = [];
      // Options of the tree as the writes change them (for the post-write check).
      let rows = [
        { id: OPT1, node_id: R, next_node_id: A },
        { id: OPT2, node_id: R, next_node_id: B },
      ];
      mockDbClient.query.mockImplementation(async (q: string, params: any[] = []) => {
        sql.push(q);
        if (q.startsWith('DELETE FROM case_options')) rows = rows.filter((r) => !params[0].includes(r.id));
        if (q.startsWith('UPDATE case_options')) rows = rows.map((r) => (r.id === params[3] ? { ...r, next_node_id: params[2] } : r));
        if (q.startsWith('INSERT INTO case_options')) rows = [...rows, { id: params[0], node_id: params[1], next_node_id: params[4] }];
        if (q.startsWith('SELECT next_node_id FROM case_options')) return { rows: rows.filter((r) => r.node_id === params[0]) };
        if (q.includes('FROM cases c')) {
          return { rows: [{ status: 'DRAFT', learning_mode: 'BRANCHING_STUDY', root_node_id: R, lecturer_id: 'lecturer-1', is_active: true, ...caseRow }] };
        }
        if (q.startsWith('SELECT id FROM case_nodes')) return { rows: [{ id: R }, { id: A }, { id: B }] };
        if (q.includes('FROM case_options o')) return { rows: [...rows] };
        if (q.includes('FROM student_reasoning')) return { rows: [{ count: opts.usedCount ?? 0 }] };
        return { rows: [], rowCount: 1 };
      });
      jest.spyOn(service, 'getCaseById').mockResolvedValue({ id: 'case-1' } as never);
      return sql;
    }

    const body = (options: Array<{ id?: string; text?: string; consequence?: string; nextNodeId: string }>) => ({
      situation: 'Tình huống',
      options: options.map((o) => ({ text: 'Phương án', consequence: 'Hệ quả', ...o })),
    });

    it('updates kept options, inserts new ones, keeps the case status and commits', async () => {
      const sql = mockTree();
      await service.updateCaseNode('case-1', R, 'lecturer-1', body([
        { id: OPT1, nextNodeId: A },
        { id: OPT2, nextNodeId: B },
        { nextNodeId: B },
      ]));
      expect(sql.filter((q) => q.startsWith('UPDATE case_options'))).toHaveLength(2);
      expect(sql.filter((q) => q.startsWith('INSERT INTO case_options'))).toHaveLength(1);
      expect(sql.some((q) => q.includes('SET status'))).toBe(false);
      expect(sql).toContain('COMMIT');
    });

    it('rejects a lecturer who does not own the course', async () => {
      mockTree({ lecturer_id: 'other' });
      await expect(service.updateCaseNode('case-1', R, 'lecturer-1', body([{ id: OPT1, nextNodeId: A }, { id: OPT2, nextNodeId: B }])))
        .rejects.toThrow(ForbiddenException);
    });

    it('rejects edits in an archived course with 409 (C1-B)', async () => {
      mockTree({ is_active: false });
      await expect(service.updateCaseNode('case-1', R, 'lecturer-1', body([{ id: OPT1, nextNodeId: A }, { id: OPT2, nextNodeId: B }])))
        .rejects.toThrow(ConflictException);
    });

    it.each(['APPROVED', 'PUBLISHED'])('rejects edits of a %s case', async (status) => {
      mockTree({ status });
      await expect(service.updateCaseNode('case-1', R, 'lecturer-1', body([{ id: OPT1, nextNodeId: A }, { id: OPT2, nextNodeId: B }])))
        .rejects.toThrow(ForbiddenException);
    });

    it('allows edits of a REVIEWED case without changing its status', async () => {
      const sql = mockTree({ status: 'REVIEWED' });
      await service.updateCaseNode('case-1', R, 'lecturer-1', body([{ id: OPT1, nextNodeId: A }, { id: OPT2, nextNodeId: B }]));
      expect(sql.some((q) => q.includes('SET status'))).toBe(false);
    });

    it('rejects a change that creates a loop and rolls back', async () => {
      const sql = mockTree();
      // A becomes a decision node pointing back to R -> loop
      await expect(service.updateCaseNode('case-1', A, 'lecturer-1', body([{ nextNodeId: R }, { nextNodeId: B }])))
        .rejects.toThrow(BadRequestException);
      expect(sql).toContain('ROLLBACK');
      expect(sql.some((q) => q.startsWith('INSERT') || q.startsWith('UPDATE case_options'))).toBe(false);
    });

    it('rejects a change that leaves a node unreachable', async () => {
      mockTree();
      // R keeps 2 options but both lead to A -> B becomes an orphan
      await expect(service.updateCaseNode('case-1', R, 'lecturer-1', body([{ id: OPT1, nextNodeId: A }, { id: OPT2, nextNodeId: A }])))
        .rejects.toThrow(/reachable/);
    });

    it('rejects a decision node with a single option', async () => {
      mockTree();
      await expect(service.updateCaseNode('case-1', R, 'lecturer-1', body([{ id: OPT1, nextNodeId: A }])))
        .rejects.toThrow(/between 2 and 4/);
    });

    it('rejects an option id that belongs to another node', async () => {
      mockTree();
      await expect(service.updateCaseNode('case-1', A, 'lecturer-1', body([{ id: OPT1, nextNodeId: B }, { nextNodeId: B }])))
        .rejects.toThrow(/does not belong/);
    });

    it('refuses to delete an option that students already chose (409)', async () => {
      mockTree({}, { usedCount: 2 });
      // drop OPT2, add a new option to B instead
      await expect(service.updateCaseNode('case-1', R, 'lecturer-1', body([{ id: OPT1, nextNodeId: A }, { nextNodeId: B }])))
        .rejects.toThrow(ConflictException);
    });

    it('rejects blank text after trimming', async () => {
      mockTree();
      await expect(service.updateCaseNode('case-1', R, 'lecturer-1', { situation: '   ', options: [] }))
        .rejects.toThrow(BadRequestException);
    });

    it('rejects the same option id listed twice (would otherwise drop the other option)', async () => {
      mockTree();
      await expect(service.updateCaseNode('case-1', R, 'lecturer-1', body([{ id: OPT1, nextNodeId: A }, { id: OPT1, nextNodeId: B }])))
        .rejects.toThrow(/listed twice/);
    });

    it('returns 409, not 500, when another table still references a removed option (FK 23503)', async () => {
      const sql = mockTree();
      const base = mockDbClient.query.getMockImplementation()!;
      mockDbClient.query.mockImplementation(async (q: string, params?: any[]) => {
        if (q.startsWith('DELETE FROM case_options')) throw Object.assign(new Error('fk'), { code: '23503' });
        return base(q, params);
      });
      await expect(service.updateCaseNode('case-1', R, 'lecturer-1', body([{ id: OPT1, nextNodeId: A }, { nextNodeId: B }])))
        .rejects.toThrow(ConflictException);
      expect(sql).toContain('ROLLBACK');
    });

    it('returns 404 for a node outside the case', async () => {
      mockTree();
      await expect(service.updateCaseNode('case-1', '00000000-0000-4000-8000-0000000000ff', 'lecturer-1', body([])))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('lifecycle status transitions (P0-DATA-03)', () => {
    it('should reject status change if lecturer does not own the course', async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: 'case-1', status: 'DRAFT', lecturer_id: 'other-lecturer' }],
      });

      await expect(
        service.updateCaseStatus('case-1', 'lecturer-1', 'REVIEWED'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject invalid transition jumping from DRAFT to PUBLISHED', async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: 'case-1', status: 'DRAFT', lecturer_id: 'lecturer-1' }],
      });

      await expect(
        service.updateCaseStatus('case-1', 'lecturer-1', 'PUBLISHED'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should enforce publishing with root node and at least one terminal node for BRANCHING_STUDY', async () => {
      // 1. Missing root node
      mockDbService.query.mockResolvedValueOnce({
        rows: [{
          id: 'case-1',
          status: 'APPROVED',
          learning_mode: 'BRANCHING_STUDY',
          root_node_id: null,
          lecturer_id: 'lecturer-1',
        }],
      });
      mockDbClient.query.mockResolvedValueOnce({}).mockResolvedValueOnce({ rows: [{ status: 'APPROVED', learning_mode: 'BRANCHING_STUDY', root_node_id: null }] });
      await expect(
        service.updateCaseStatus('case-1', 'lecturer-1', 'PUBLISHED'),
      ).rejects.toThrow(ForbiddenException);

      // 2. Has root node but 0 terminal nodes
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{
            id: 'case-1',
            status: 'APPROVED',
            learning_mode: 'BRANCHING_STUDY',
            root_node_id: 'node-1',
            lecturer_id: 'lecturer-1',
          }],
        });

      mockDbClient.query.mockResolvedValueOnce({}).mockResolvedValueOnce({ rows: [{ status: 'APPROVED', learning_mode: 'BRANCHING_STUDY', root_node_id: 'node-1' }] }).mockResolvedValueOnce({ rows: [{ id: 'node-1', is_terminal: false }, { id: 'node-2', is_terminal: false }] });
      await expect(
        service.updateCaseStatus('case-1', 'lecturer-1', 'PUBLISHED'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should allow valid transition from APPROVED to PUBLISHED for BRANCHING_STUDY with terminal node', async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{
            id: 'case-1',
            status: 'APPROVED',
            learning_mode: 'BRANCHING_STUDY',
            root_node_id: 'node-1',
            lecturer_id: 'lecturer-1',
          }],
        });
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ status: 'APPROVED', learning_mode: 'BRANCHING_STUDY', root_node_id: 'node-1' }] }) // locked snapshot
        .mockResolvedValueOnce({ rows: [{ id: 'node-1', is_terminal: false }, { id: 'node-2', is_terminal: true }] })
        .mockResolvedValueOnce({ rows: [{ node_id: 'node-1', next_node_id: 'node-2' }, { node_id: 'node-1', next_node_id: 'node-2' }] })
        .mockResolvedValueOnce({}) // UPDATE
        .mockResolvedValueOnce({}); // COMMIT

      const result = await service.updateCaseStatus('case-1', 'lecturer-1', 'PUBLISHED');
      expect(result).toEqual({ id: 'case-1', status: 'PUBLISHED' });
      expect(mockDbClient.query).toHaveBeenCalledWith(expect.stringContaining('FOR UPDATE'), ['case-1']);
      expect(mockDbClient.query).toHaveBeenCalledWith('COMMIT');
    });

    it('should allow valid transition to PUBLISHED for REVIEW_STUDY case without root node when context and problem exist', async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{
            id: 'case-review-1',
            status: 'APPROVED',
            learning_mode: 'REVIEW_STUDY',
            root_node_id: null, // No root node for Review Study
            context_text: 'Comprehensive business case context and market data',
            problem_text: 'What turnaround strategy should the executive committee adopt?',
            lecturer_id: 'lecturer-1',
          }],
        });
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ status: 'APPROVED', learning_mode: 'REVIEW_STUDY', context_text: 'Context', problem_text: 'Problem' }] }) // case row FOR UPDATE
        .mockResolvedValueOnce({}) // UPDATE
        .mockResolvedValueOnce({}); // COMMIT

      const result = await service.updateCaseStatus('case-review-1', 'lecturer-1', 'PUBLISHED');
      expect(result).toEqual({ id: 'case-review-1', status: 'PUBLISHED' });
    });

    it('should reject publishing REVIEW_STUDY case if context_text or problem_text is missing', async () => {
      // Missing context_text
      mockDbService.query.mockResolvedValueOnce({
        rows: [{
          id: 'case-review-1',
          status: 'APPROVED',
          learning_mode: 'REVIEW_STUDY',
          root_node_id: null,
          context_text: '',
          problem_text: 'Some problem',
          lecturer_id: 'lecturer-1',
        }],
      });

      mockDbClient.query.mockResolvedValueOnce({}).mockResolvedValueOnce({ rows: [{ status: 'APPROVED', learning_mode: 'REVIEW_STUDY', context_text: '', problem_text: '' }] });
      await expect(
        service.updateCaseStatus('case-review-1', 'lecturer-1', 'PUBLISHED'),
      ).rejects.toThrow(BadRequestException);

      // Missing problem_text
      mockDbService.query.mockResolvedValueOnce({
        rows: [{
          id: 'case-review-1',
          status: 'APPROVED',
          learning_mode: 'REVIEW_STUDY',
          root_node_id: null,
          context_text: 'Some context',
          problem_text: null,
          lecturer_id: 'lecturer-1',
        }],
      });

      mockDbClient.query.mockResolvedValueOnce({}).mockResolvedValueOnce({ rows: [{ status: 'APPROVED', learning_mode: 'REVIEW_STUDY', context_text: '', problem_text: '' }] });
      await expect(
        service.updateCaseStatus('case-review-1', 'lecturer-1', 'PUBLISHED'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('D5: a published case with attempts cannot return to DRAFT (PO 2026-11-27, INV-01, Spec 023 F-QG2-02)', () => {
    const publishedRow = { rows: [{ id: 'case-1', case_group_id: 'case-1', version: 1, status: 'PUBLISHED', learning_mode: 'BRANCHING_STUDY', root_node_id: 'n-1', lecturer_id: 'lecturer-1' }] };

    it('rejects PUBLISHED → DRAFT with 409 when the case has at least one attempt, and changes nothing', async () => {
      mockDbService.query.mockResolvedValueOnce(publishedRow);
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 'case-1', version: 1, status: 'PUBLISHED' }] }) // ORDER BY id ASC FOR UPDATE
        .mockResolvedValueOnce({ rows: [{ id: 'case-1', version: 1, status: 'PUBLISHED' }] }) // post-lock sibling check
        .mockResolvedValueOnce({ rows: [{ count: 1 }] }) // attempts
        .mockResolvedValueOnce({}); // ROLLBACK

      await expect(service.updateCaseStatus('case-1', 'lecturer-1', 'DRAFT')).rejects.toThrow(
        new ConflictException('A published case that students have attempted cannot return to DRAFT'),
      );
      expect(mockDbClient.query).toHaveBeenCalledWith(
        'SELECT COUNT(*)::int AS count FROM branching_attempts WHERE case_id = $1',
        ['case-1'],
      );
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('UPDATE cases'), expect.anything());
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbClient.release).toHaveBeenCalled();
      expect(mockAuditService.record).not.toHaveBeenCalled();
    });

    it('allows PUBLISHED → DRAFT when the case has no attempt and no sibling draft/newer version (case stays editable as before)', async () => {
      mockDbService.query.mockResolvedValueOnce(publishedRow);
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 'case-1', version: 1, status: 'PUBLISHED' }] }) // ORDER BY id ASC FOR UPDATE
        .mockResolvedValueOnce({ rows: [{ id: 'case-1', version: 1, status: 'PUBLISHED' }] }) // post-lock sibling check
        .mockResolvedValueOnce({ rows: [{ count: 0 }] }) // attempts
        .mockResolvedValueOnce({}) // UPDATE
        .mockResolvedValueOnce({}); // COMMIT

      await expect(service.updateCaseStatus('case-1', 'lecturer-1', 'DRAFT')).resolves.toEqual({ id: 'case-1', status: 'DRAFT' });
      expect(mockDbClient.query).toHaveBeenCalledWith('UPDATE cases SET status = $1, updated_at = NOW() WHERE id = $2', ['DRAFT', 'case-1']);
      expect(mockAuditService.record).toHaveBeenCalledWith(expect.objectContaining({ type: 'CASE_STATUS_CHANGED', meta: { from: 'PUBLISHED', to: 'DRAFT' } }));
    });

    it('rejects PUBLISHED → DRAFT with 409 when a sibling unpublished draft or newer version exists in case_group_id (F-QG2-02)', async () => {
      // Case 1: sibling v2 DRAFT exists -> 409 UNPUBLISHED_VERSION_EXISTS
      mockDbService.query.mockResolvedValueOnce(publishedRow);
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [
            { id: 'case-1', version: 1, status: 'PUBLISHED' },
            { id: 'case-2-draft', version: 2, status: 'DRAFT' },
          ],
        })
        .mockResolvedValueOnce({
          rows: [
            { id: 'case-1', version: 1, status: 'PUBLISHED' },
            { id: 'case-2-draft', version: 2, status: 'DRAFT' },
          ],
        })
        .mockResolvedValueOnce({}); // ROLLBACK

      try {
        await service.updateCaseStatus('case-1', 'lecturer-1', 'DRAFT');
        fail('Expected ConflictException');
      } catch (e: any) {
        expect(e).toBeInstanceOf(ConflictException);
        expect(e.getResponse()).toMatchObject({
          code: 'UNPUBLISHED_VERSION_EXISTS',
          draftCaseId: 'case-2-draft',
        });
      }
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('UPDATE cases'), expect.anything());

      // Case 2: sibling v2 PUBLISHED exists (case-1 is superseded) -> 409 CASE_VERSION_SUPERSEDED
      mockDbService.query.mockResolvedValueOnce(publishedRow);
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [
            { id: 'case-1', version: 1, status: 'PUBLISHED' },
            { id: 'case-2-pub', version: 2, status: 'PUBLISHED' },
          ],
        })
        .mockResolvedValueOnce({
          rows: [
            { id: 'case-1', version: 1, status: 'PUBLISHED' },
            { id: 'case-2-pub', version: 2, status: 'PUBLISHED' },
          ],
        })
        .mockResolvedValueOnce({}); // ROLLBACK

      try {
        await service.updateCaseStatus('case-1', 'lecturer-1', 'DRAFT');
        fail('Expected ConflictException');
      } catch (e: any) {
        expect(e).toBeInstanceOf(ConflictException);
        expect(e.getResponse()).toMatchObject({
          code: 'CASE_VERSION_SUPERSEDED',
        });
      }
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('UPDATE cases'), expect.anything());
    });

    it('does not count attempts for other transitions (e.g. APPROVED → DRAFT)', async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [{ ...publishedRow.rows[0], status: 'APPROVED' }] });
      mockDbClient.query
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [{ status: 'APPROVED' }] })
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({});

      await expect(service.updateCaseStatus('case-1', 'lecturer-1', 'DRAFT')).resolves.toEqual({ id: 'case-1', status: 'DRAFT' });
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('branching_attempts'), expect.anything());
    });

    it('returns 409 and does not overwrite when the status changed between the check and the lock', async () => {
      mockDbService.query.mockResolvedValueOnce(publishedRow);
      mockDbClient.query
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [{ id: 'case-1', version: 1, status: 'DRAFT' }] }) // someone else changed it meanwhile
        .mockResolvedValueOnce({}); // ROLLBACK

      await expect(service.updateCaseStatus('case-1', 'lecturer-1', 'DRAFT')).rejects.toThrow(ConflictException);
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('UPDATE cases'), expect.anything());
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
    });
  });

  describe('student access restriction and data privacy (P0-SEC-01 & P0-SEC-02, H1, H2)', () => {
    it('H1: rejects missing or unknown role with 403 ForbiddenException', async () => {
      await expect(service.getCaseById('case-1')).rejects.toThrow(ForbiddenException);
      await expect(service.getCaseById('case-1', 'GUEST', 'u-1')).rejects.toThrow(ForbiddenException);
      expect(mockDbService.query).not.toHaveBeenCalled();
    });

    it('H1: should forbid student from accessing non-published case with SQL status filter', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [] }) // PUBLISHED query returns empty
        .mockResolvedValueOnce({ rows: [{ id: 'case-1' }] }); // id-only existence check

      await expect(service.getCaseById('case-1', 'STUDENT', 'student-1')).rejects.toThrow(
        new ForbiddenException('Students can only access PUBLISHED cases'),
      );
      expect(mockDbService.query.mock.calls[0][0]).toContain("c.status = 'PUBLISHED'");
      expect(mockDbService.query.mock.calls[0][1]).toEqual(['case-1', 'student-1']);
    });

    it('H1: returns 404 NotFoundException when case does not exist for student', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

      await expect(service.getCaseById('missing-case', 'STUDENT', 'student-1')).rejects.toThrow(NotFoundException);
    });

    it('H1: should allow student accessing published case but HIDE nodes, options, and consequences', async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{
          id: 'case-1',
          title: 'Business Ethics Case',
          description: 'A study on supply chain ethics',
          course_id: 'course-1',
          status: 'PUBLISHED',
          learning_mode: 'BRANCHING_STUDY',
          context_text: null,
          problem_text: null,
          created_at: '2026-01-01',
          updated_at: '2026-01-01',
          lecturer_id: 'lecturer-1',
        }],
      });

      const result = await service.getCaseById('case-1', 'STUDENT');

      expect(mockDbService.query.mock.calls[0][0]).toContain("c.status = 'PUBLISHED'");
      expect(result.status).toBe('PUBLISHED');
      expect(result.title).toBe('Business Ethics Case');
      // P0-SEC-02: Nodes and options MUST NOT be returned in student DTO
      expect(result.nodes).toBeUndefined();
      expect(result.all_options).toBeUndefined();
    });

    it('H1: should return full tree with nodes and consequences for owner lecturer using SQL lecturer_id filter', async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{
            id: 'case-1',
            status: 'PUBLISHED',
            lecturer_id: 'lecturer-1',
          }],
        })
        .mockResolvedValueOnce({
          rows: [{ id: 'node-1', situation: 'Crisis Situation', node_index: 0 }],
        })
        .mockResolvedValueOnce({
          rows: [{ id: 'opt-1', node_id: 'node-1', consequence: 'Severe stock drop' }],
        });

      const result = await service.getCaseById('case-1', 'LECTURER', 'lecturer-1');

      expect(mockDbService.query.mock.calls[0][0]).toContain('co.lecturer_id = $2');
      expect(mockDbService.query.mock.calls[0][1]).toEqual(['case-1', 'lecturer-1']);
      expect(result.nodes).toBeDefined();
      expect(result.nodes[0].options[0].consequence).toBe('Severe stock drop');
    });

    it('H1: forbids non-owner lecturer with 403 and returns 404 when missing', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: 'case-1' }] });
      await expect(service.getCaseById('case-1', 'LECTURER', 'other-lecturer')).rejects.toThrow(ForbiddenException);

      mockDbService.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });
      await expect(service.getCaseById('missing-case', 'LECTURER', 'other-lecturer')).rejects.toThrow(NotFoundException);
    });

    it('H1: allows ADMIN to read any case with full tree and no owner filter', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'case-1', status: 'DRAFT', lecturer_id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'node-1', situation: 'Sit', node_index: 0 }] })
        .mockResolvedValueOnce({ rows: [] });

      const result = await service.getCaseById('case-1', 'ADMIN', 'admin-1');
      expect(mockDbService.query.mock.calls[0][0]).not.toContain('lecturer_id =');
      expect(mockDbService.query.mock.calls[0][1]).toEqual(['case-1']);
      expect(result.nodes).toHaveLength(1);
    });

    it('H2: getCasesByCourse enforces role, course existence (404), lecturer owner (403) and student enrollment (403)', async () => {
      await expect(service.getCasesByCourse('c-1', { id: 'u-1', role: 'UNKNOWN' })).rejects.toThrow(ForbiddenException);

      // Unknown course -> 404
      mockDbService.query.mockResolvedValueOnce({ rows: [] });
      await expect(service.getCasesByCourse('missing', { id: 'admin-1', role: 'ADMIN' })).rejects.toThrow(NotFoundException);

      // ADMIN -> all statuses
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'c-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'k-1', status: 'DRAFT' }] });
      await expect(service.getCasesByCourse('c-1', { id: 'admin-1', role: 'ADMIN' })).resolves.toHaveLength(1);

      // LECTURER owner -> SQL includes lecturer_id = $2
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'c-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'k-1', status: 'DRAFT' }] });
      await service.getCasesByCourse('c-1', { id: 'lect-1', role: 'LECTURER' });
      expect(mockDbService.query.mock.calls[4][0]).toContain('lecturer_id = $2');
      expect(mockDbService.query.mock.calls[4][1]).toEqual(['c-1', 'lect-1']);

      // LECTURER non-owner -> 403
      mockDbService.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: 'c-1' }] });
      await expect(service.getCasesByCourse('c-1', { id: 'lect-2', role: 'LECTURER' })).rejects.toThrow(ForbiddenException);

      // STUDENT not enrolled -> 403
      mockDbService.query
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: 'c-1' }] });
      await expect(service.getCasesByCourse('c-1', { id: 'stu-2', role: 'STUDENT' })).rejects.toThrow(ForbiddenException);

      // STUDENT enrolled -> SQL checks course_enrollments + PUBLISHED + exact columns
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'enr-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'k-pub', status: 'PUBLISHED' }] });
      await service.getCasesByCourse('c-1', { id: 'stu-1', role: 'STUDENT' });
      const studentCasesSql = mockDbService.query.mock.calls[10][0] as string;
      expect(studentCasesSql).toContain('course_enrollments');
      expect(studentCasesSql).toContain("c.status = 'PUBLISHED'");
      expect(studentCasesSql).toContain('is_completed_by_student');
      expect(studentCasesSql).toContain('has_lecturer_feedback');
      expect(studentCasesSql).toContain('latest_completed_attempt_id');
      expect(studentCasesSql).toContain('latest_feedback_attempt_id');
      expect(studentCasesSql).toContain('review_submission_id');
      expect(studentCasesSql).not.toContain('SELECT *');
      expect(studentCasesSql).not.toContain('grounding_json');
      expect(studentCasesSql).not.toContain('context_text');
      expect(studentCasesSql).not.toContain('problem_text');
      expect(mockDbService.query.mock.calls[10][1]).toEqual(['c-1', 'stu-1']);
    });
  });

  describe('Manual REVIEW_STUDY authoring, updateCase & ReviewStudy D5 (RCV-04)', () => {
    it('createCase creates a DRAFT REVIEW_STUDY case with root_node_id=NULL and zero CASE_GENERATED audit', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] }) // course ownership check
        .mockResolvedValueOnce({ rows: [{ id: 'case-manual-1', status: 'DRAFT', learning_mode: 'REVIEW_STUDY', root_node_id: null, lecturer_id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [] }); // getCaseById nodes
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ is_active: true }] }) // FOR SHARE
        .mockResolvedValueOnce({}) // INSERT INTO cases
        .mockResolvedValueOnce({}); // COMMIT

      const result = await service.createCase('lecturer-1', {
        courseId: 'course-1',
        learningMode: 'REVIEW_STUDY',
        title: '  Phân tích chuỗi cung ứng  ',
        description: 'Mô tả ngắn',
        contextText: 'Bối cảnh',
        problemText: 'Vấn đề',
      });

      expect(result.status).toBe('DRAFT');
      expect(result.learning_mode).toBe('REVIEW_STUDY');
      expect(mockDbClient.query).toHaveBeenCalledWith(
        expect.stringContaining("'REVIEW_STUDY', NULL"),
        expect.arrayContaining(['  Phân tích chuỗi cung ứng  '.trim(), 'Mô tả ngắn', 'course-1', 'lecturer-1', 'Bối cảnh', 'Vấn đề']),
      );
      expect(mockAuditService.record).not.toHaveBeenCalled();
    });

    it('createCase rejects missing/foreign course (404), archived course (409), and invalid mode (400)', async () => {
      await expect(
        service.createCase('lecturer-1', {
          courseId: 'course-1',
          learningMode: 'BRANCHING_STUDY' as any,
          title: 'Invalid mode',
        }),
      ).rejects.toThrow(BadRequestException);

      mockDbService.query.mockResolvedValueOnce({ rows: [] });
      await expect(
        service.createCase('lecturer-1', {
          courseId: 'course-1',
          learningMode: 'REVIEW_STUDY',
          title: 'Unknown course',
        }),
      ).rejects.toThrow(NotFoundException);

      mockDbService.query.mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: false }] });
      await expect(
        service.createCase('lecturer-1', {
          courseId: 'course-1',
          learningMode: 'REVIEW_STUDY',
          title: 'Archived course',
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('createCase rejects explicit null or non-string description/contextText/problemText with 400 (R04-QG2-M01)', async () => {
      for (const field of ['description', 'contextText', 'problemText'] as const) {
        await expect(
          service.createCase('lecturer-1', {
            courseId: 'course-1',
            learningMode: 'REVIEW_STUDY',
            title: 'Null optional field',
            [field]: null as any,
          }),
        ).rejects.toThrow(BadRequestException);

        await expect(
          service.createCase('lecturer-1', {
            courseId: 'course-1',
            learningMode: 'REVIEW_STUDY',
            title: 'Numeric optional field',
            [field]: 12345 as any,
          }),
        ).rejects.toThrow(BadRequestException);
      }

      await expect(
        service.createCase('lecturer-1', {
          courseId: 'course-1',
          learningMode: 'REVIEW_STUDY',
          title: 'Overlong description',
          description: 'x'.repeat(5001),
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('updateCase persists context_text and problem_text for REVIEW_STUDY under FOR UPDATE lock', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ status: 'DRAFT', learning_mode: 'REVIEW_STUDY', lecturer_id: 'lecturer-1', is_active: true }] })
        .mockResolvedValueOnce({ rows: [{ id: 'case-r1', status: 'DRAFT', learning_mode: 'REVIEW_STUDY', context_text: 'Ctx', problem_text: 'Prob', lecturer_id: 'lecturer-1' }] })
        .mockResolvedValueOnce({ rows: [] });
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ status: 'DRAFT', learning_mode: 'REVIEW_STUDY', is_active: true }] }) // FOR UPDATE
        .mockResolvedValueOnce({}) // UPDATE
        .mockResolvedValueOnce({}); // COMMIT

      const updated = await service.updateCase('case-r1', 'lecturer-1', {
        title: 'Updated title',
        contextText: 'Ctx',
        problemText: 'Prob',
      });

      expect(updated.context_text).toBe('Ctx');
      expect(mockDbClient.query).toHaveBeenCalledWith(expect.stringContaining('FOR UPDATE OF c'), ['case-r1']);
      expect(mockDbClient.query).toHaveBeenCalledWith(
        expect.stringContaining('context_text = $2, problem_text = $3'),
        ['Updated title', 'Ctx', 'Prob', 'case-r1'],
      );
      expect(mockDbClient.query).toHaveBeenCalledWith('COMMIT');
    });

    it('updateCase rejects nodes on REVIEW_STUDY, contextText/problemText on BRANCHING_STUDY, archived course, and locked PUBLISHED status', async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [{ status: 'DRAFT', learning_mode: 'REVIEW_STUDY', lecturer_id: 'lecturer-1', is_active: true }] });
      await expect(service.updateCase('case-r1', 'lecturer-1', { nodes: [] })).rejects.toThrow(BadRequestException);

      mockDbService.query.mockResolvedValueOnce({ rows: [{ status: 'DRAFT', learning_mode: 'BRANCHING_STUDY', lecturer_id: 'lecturer-1', is_active: true }] });
      await expect(service.updateCase('case-b1', 'lecturer-1', { contextText: 'Nope' })).rejects.toThrow(BadRequestException);

      mockDbService.query.mockResolvedValueOnce({ rows: [{ status: 'DRAFT', learning_mode: 'REVIEW_STUDY', lecturer_id: 'lecturer-1', is_active: false }] });
      await expect(service.updateCase('case-r1', 'lecturer-1', { title: 'Blocked' })).rejects.toThrow(ConflictException);

      mockDbService.query.mockResolvedValueOnce({ rows: [{ status: 'DRAFT', learning_mode: 'REVIEW_STUDY', lecturer_id: 'lecturer-1', is_active: true }] });
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ status: 'PUBLISHED', learning_mode: 'REVIEW_STUDY', is_active: true }] }); // locked status changed
      await expect(service.updateCase('case-r1', 'lecturer-1', { title: 'Race' })).rejects.toThrow(ForbiddenException);
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
    });

    it.each(['REVIEWED', 'APPROVED', 'PUBLISHED'] as const)(
      'updateCaseStatus blocks advancing REVIEW_STUDY to %s when context_text or problem_text is blank (400)',
      async (target) => {
        const fromStatus = target === 'REVIEWED' ? 'DRAFT' : target === 'APPROVED' ? 'REVIEWED' : 'APPROVED';
        mockDbService.query.mockResolvedValueOnce({
          rows: [{ id: 'case-r1', status: fromStatus, learning_mode: 'REVIEW_STUDY', lecturer_id: 'lecturer-1' }],
        });
        mockDbClient.query
          .mockResolvedValueOnce({})
          .mockResolvedValueOnce({ rows: [{ status: fromStatus, learning_mode: 'REVIEW_STUDY', context_text: '   ', problem_text: 'Problem' }] });

        await expect(service.updateCaseStatus('case-r1', 'lecturer-1', target)).rejects.toThrow(BadRequestException);
        expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      },
    );

    it('ReviewStudy D5: rejects PUBLISHED -> DRAFT with 409 when review_study_submissions count > 0, allows when 0', async () => {
      const pubReviewRow = { rows: [{ id: 'case-r1', case_group_id: 'case-r1', version: 1, status: 'PUBLISHED', learning_mode: 'REVIEW_STUDY', lecturer_id: 'lecturer-1' }] };
      mockDbService.query.mockResolvedValueOnce(pubReviewRow);
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 'case-r1', version: 1, status: 'PUBLISHED', learning_mode: 'REVIEW_STUDY' }] }) // ORDER BY id ASC FOR UPDATE
        .mockResolvedValueOnce({ rows: [{ id: 'case-r1', version: 1, status: 'PUBLISHED' }] }) // post-lock sibling check
        .mockResolvedValueOnce({ rows: [{ count: 1 }] }); // review_study_submissions

      await expect(service.updateCaseStatus('case-r1', 'lecturer-1', 'DRAFT')).rejects.toThrow(ConflictException);
      expect(mockDbClient.query).toHaveBeenCalledWith(
        'SELECT COUNT(*)::int AS count FROM review_study_submissions WHERE case_id = $1',
        ['case-r1'],
      );
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');

      mockDbService.query.mockResolvedValueOnce(pubReviewRow);
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [{ id: 'case-r1', version: 1, status: 'PUBLISHED', learning_mode: 'REVIEW_STUDY' }] }) // ORDER BY id ASC FOR UPDATE
        .mockResolvedValueOnce({ rows: [{ id: 'case-r1', version: 1, status: 'PUBLISHED' }] }) // post-lock sibling check
        .mockResolvedValueOnce({ rows: [{ count: 0 }] }) // 0 submissions
        .mockResolvedValueOnce({}) // UPDATE
        .mockResolvedValueOnce({}); // COMMIT

      await expect(service.updateCaseStatus('case-r1', 'lecturer-1', 'DRAFT')).resolves.toEqual({ id: 'case-r1', status: 'DRAFT' });
    });
  });

  describe('Spec 023: Case Versioning Lineage, Deep Clone & Student Version Routing (OPT-D D1–D4, F-QG2-01)', () => {
    it('getCasesByCourse uses DISTINCT ON (c.case_group_id) student routing prioritizing student activity before version DESC', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'enr-1' }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'case-v1', title: 'Case v1', description: null, course_id: 'c-1', status: 'PUBLISHED', learning_mode: 'BRANCHING_STUDY', created_at: '2026-01-01', updated_at: '2026-01-01' }],
        });

      const rows = await service.getCasesByCourse('c-1', { id: 'stu-1', role: 'STUDENT' });
      expect(rows).toHaveLength(1);
      const sql = mockDbService.query.mock.calls[1][0] as string;
      expect(sql).toContain('DISTINCT ON (c.case_group_id)');
      expect(sql).toContain("c.status = 'PUBLISHED'");
      expect(sql).toContain('branching_attempts');
      expect(sql).toContain('review_study_submissions');
      expect(sql).toContain('c.version DESC');
    });

    it('createCaseVersion deep-clones BRANCHING_STUDY tree with remapped UUIDs, zero cross-version pointers, and deadlock-free id ASC locking', async () => {
      const v1Id = '10000000-0000-4000-8000-000000000001';
      const groupId = v1Id;
      const oldRoot = '20000000-0000-4000-8000-000000000001';
      const oldEnd = '20000000-0000-4000-8000-000000000002';
      const oldOpt1 = '30000000-0000-4000-8000-000000000001';
      const oldOpt2 = '30000000-0000-4000-8000-000000000002';

      mockDbClient.query
        .mockResolvedValueOnce({}) // 0: BEGIN
        .mockResolvedValueOnce({
          rows: [{ id: v1Id, case_group_id: groupId, lecturer_id: 'lecturer-1', is_active: true }],
        }) // 1: Step 1 0-lock lookup
        .mockResolvedValueOnce({
          rows: [{
            id: v1Id,
            case_group_id: groupId,
            course_id: 'course-1',
            status: 'PUBLISHED',
            version: 1,
            learning_mode: 'BRANCHING_STUDY',
            title: 'Supply Chain Dilemma',
            description: 'Desc',
            root_node_id: oldRoot,
            context_text: null,
            problem_text: null,
            lecturer_id: 'lecturer-1',
            is_active: true,
          }],
        }) // 2: Step 2 ORDER BY c.id ASC FOR UPDATE OF c
        .mockResolvedValueOnce({ rows: [{ id: v1Id, version: 1, status: 'PUBLISHED' }] }) // 3: Step 3 fresh post-lock group snapshot
        .mockResolvedValueOnce({}) // 4: INSERT INTO cases (v2 DRAFT)
        .mockResolvedValueOnce({
          rows: [
            { id: oldRoot, situation: 'Root sit', is_terminal: false, node_index: 0 },
            { id: oldEnd, situation: 'Terminal sit', is_terminal: true, node_index: 1 },
          ],
        }) // 5: SELECT case_nodes
        .mockResolvedValueOnce({}) // 6: INSERT node 0
        .mockResolvedValueOnce({}) // 7: INSERT node 1
        .mockResolvedValueOnce({
          rows: [
            { id: oldOpt1, node_id: oldRoot, option_text: 'Opt A', consequence: 'Cons A', next_node_id: oldEnd },
            { id: oldOpt2, node_id: oldRoot, option_text: 'Opt B', consequence: 'Cons B', next_node_id: oldEnd },
          ],
        }) // 8: SELECT case_options
        .mockResolvedValueOnce({}) // 9: INSERT opt 1
        .mockResolvedValueOnce({}) // 10: INSERT opt 2
        .mockResolvedValueOnce({}) // 11: UPDATE root_node_id
        .mockResolvedValueOnce({}); // 12: COMMIT

      // getCaseById for cloned v2
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{
            id: 'cloned-v2',
            case_group_id: groupId,
            parent_case_id: v1Id,
            version: 2,
            status: 'DRAFT',
            learning_mode: 'BRANCHING_STUDY',
            lecturer_id: 'lecturer-1',
          }],
        })
        .mockResolvedValueOnce({ rows: [] });

      const cloned = await service.createCaseVersion(v1Id, 'lecturer-1');
      expect(cloned.version).toBe(2);
      expect(cloned.status).toBe('DRAFT');

      expect(mockDbClient.query.mock.calls[1][0]).not.toContain('FOR UPDATE');
      expect(mockDbClient.query.mock.calls[2][0]).toContain('ORDER BY c.id ASC');
      expect(mockDbClient.query.mock.calls[2][0]).toContain('FOR UPDATE OF c');

      const insertCaseParams = mockDbClient.query.mock.calls[4][1];
      const newCaseId = insertCaseParams[0];
      expect(newCaseId).not.toBe(v1Id);
      expect(insertCaseParams[1]).toBe(groupId);
      expect(insertCaseParams[2]).toBe(v1Id);
      expect(insertCaseParams[3]).toBe(2);

      const newRootId = mockDbClient.query.mock.calls[6][1][0];
      const newEndId = mockDbClient.query.mock.calls[7][1][0];
      expect(newRootId).not.toBe(oldRoot);
      expect(newEndId).not.toBe(oldEnd);

      const insOpt1Params = mockDbClient.query.mock.calls[9][1];
      expect(insOpt1Params[0]).not.toBe(oldOpt1);
      expect(insOpt1Params[1]).toBe(newRootId);
      expect(insOpt1Params[4]).toBe(newEndId);

      const updateRootParams = mockDbClient.query.mock.calls[11][1];
      expect(updateRootParams).toEqual([newRootId, newCaseId]);
      expect(mockDbClient.query).toHaveBeenCalledWith('COMMIT');
    });

    it('createCaseVersion clones REVIEW_STUDY context_text/problem_text and enforces 409/403/404 guards', async () => {
      const rv1Id = '40000000-0000-4000-8000-000000000001';

      // 1) Missing case -> 404
      mockDbClient.query
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({});
      await expect(service.createCaseVersion('missing', 'lecturer-1')).rejects.toThrow(NotFoundException);

      // 2) Non-owner -> 403
      mockDbClient.query
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [{ id: rv1Id, case_group_id: rv1Id, lecturer_id: 'other', is_active: true }] })
        .mockResolvedValueOnce({});
      await expect(service.createCaseVersion(rv1Id, 'lecturer-1')).rejects.toThrow(ForbiddenException);

      // 3) Source not PUBLISHED -> 409 SOURCE_CASE_NOT_PUBLISHED
      mockDbClient.query
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [{ id: rv1Id, case_group_id: rv1Id, lecturer_id: 'lecturer-1', is_active: true }] })
        .mockResolvedValueOnce({ rows: [{ id: rv1Id, case_group_id: rv1Id, lecturer_id: 'lecturer-1', is_active: true, status: 'APPROVED' }] })
        .mockResolvedValueOnce({});
      await expect(service.createCaseVersion(rv1Id, 'lecturer-1')).rejects.toThrow(ConflictException);

      // 4) Unpublished sibling draft already exists -> 409 UNPUBLISHED_VERSION_EXISTS with draftCaseId
      mockDbClient.query
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [{ id: rv1Id, case_group_id: rv1Id, lecturer_id: 'lecturer-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: rv1Id, case_group_id: rv1Id, lecturer_id: 'lecturer-1', is_active: true, status: 'PUBLISHED', version: 1 }],
        })
        .mockResolvedValueOnce({
          rows: [
            { id: rv1Id, version: 1, status: 'PUBLISHED' },
            { id: 'draft-v2', version: 2, status: 'DRAFT' },
          ],
        })
        .mockResolvedValueOnce({});
      try {
        await service.createCaseVersion(rv1Id, 'lecturer-1');
        fail('Expected ConflictException');
      } catch (e: any) {
        expect(e).toBeInstanceOf(ConflictException);
        expect(e.getResponse()).toMatchObject({
          code: 'UNPUBLISHED_VERSION_EXISTS',
          draftCaseId: 'draft-v2',
        });
      }

      // 5) Happy-path REVIEW_STUDY clone
      mockDbClient.query
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [{ id: rv1Id, case_group_id: rv1Id, lecturer_id: 'lecturer-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{
            id: rv1Id,
            case_group_id: rv1Id,
            course_id: 'course-1',
            status: 'PUBLISHED',
            version: 1,
            learning_mode: 'REVIEW_STUDY',
            title: 'Review Title',
            description: 'Review Desc',
            root_node_id: null,
            context_text: 'Ctx v1',
            problem_text: 'Prob v1',
            lecturer_id: 'lecturer-1',
            is_active: true,
          }],
        })
        .mockResolvedValueOnce({ rows: [{ id: rv1Id, version: 1, status: 'PUBLISHED' }] })
        .mockResolvedValueOnce({}) // INSERT INTO cases
        .mockResolvedValueOnce({}); // COMMIT
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: 'rv2-id', version: 2, status: 'DRAFT', learning_mode: 'REVIEW_STUDY', context_text: 'Ctx v1', problem_text: 'Prob v1', lecturer_id: 'lecturer-1' }],
        })
        .mockResolvedValueOnce({ rows: [] });

      const rv2 = await service.createCaseVersion(rv1Id, 'lecturer-1');
      expect(rv2.version).toBe(2);
      expect(rv2.context_text).toBe('Ctx v1');
    });

    it('listCaseVersions enforces LECTURER owner / ADMIN RBAC and marks latest published version', async () => {
      await expect(service.listCaseVersions('case-1', { id: 'stu-1', role: 'STUDENT' })).rejects.toThrow(ForbiddenException);

      mockDbService.query.mockResolvedValueOnce({ rows: [{ id: 'case-1', case_group_id: 'grp-1', course_id: 'c-1', lecturer_id: 'other-lect' }] });
      await expect(service.listCaseVersions('case-1', { id: 'lect-1', role: 'LECTURER' })).rejects.toThrow(ForbiddenException);

      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'case-1', case_group_id: 'grp-1', course_id: 'c-1', lecturer_id: 'lect-1' }] })
        .mockResolvedValueOnce({
          rows: [
            { id: 'case-2', case_group_id: 'grp-1', parent_case_id: 'case-1', course_id: 'c-1', title: 'V2', learning_mode: 'BRANCHING_STUDY', status: 'PUBLISHED', version: 2, attempt_count: 0, submission_count: 0, created_at: '2026-01-02', updated_at: '2026-01-02' },
            { id: 'case-1', case_group_id: 'grp-1', parent_case_id: null, course_id: 'c-1', title: 'V1', learning_mode: 'BRANCHING_STUDY', status: 'PUBLISHED', version: 1, attempt_count: 3, submission_count: 0, created_at: '2026-01-01', updated_at: '2026-01-01' },
          ],
        });

      const list = await service.listCaseVersions('case-1', { id: 'lect-1', role: 'LECTURER' });
      expect(list).toHaveLength(2);
      expect(list[0]).toMatchObject({ id: 'case-2', version: 2, is_latest_published: true, has_student_activity: false });
      expect(list[1]).toMatchObject({ id: 'case-1', version: 1, is_latest_published: false, has_student_activity: true, attempt_count: 3 });
    });
  });

  describe('Spec 024 (C3, C4, UI-DC-01): maxAttempts, isPivotal, and courseName on PUBLISHED cases', () => {
    it('returns course_name, course_code, and max_attempts on getCaseById for STUDENT without leaking nodes', async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [
          {
            id: 'case-pub-1',
            title: 'Strategic Supply Chain',
            description: 'Desc',
            course_id: 'course-1',
            course_name: 'Quản trị Chiến lược',
            course_code: 'BUS301',
            status: 'PUBLISHED',
            learning_mode: 'BRANCHING_STUDY',
            max_attempts: 2,
            context_text: null,
            problem_text: null,
            created_at: '2026-12-06',
            updated_at: '2026-12-06',
          },
        ],
      });

      const res = await service.getCaseById('case-pub-1', 'STUDENT', 'stu-1');
      expect(res).toMatchObject({
        id: 'case-pub-1',
        course_name: 'Quản trị Chiến lược',
        course_code: 'BUS301',
        max_attempts: 2,
      });
      expect((res as any).nodes).toBeUndefined();
    });

    it('persists maxAttempts on Branching Study updateCase and rejects maxAttempts on Review Study', async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ status: 'DRAFT', learning_mode: 'REVIEW_STUDY', lecturer_id: 'lect-1', is_active: true }],
      });
      await expect(
        service.updateCase('case-rv', 'lect-1', { maxAttempts: 2 }),
      ).rejects.toThrow(BadRequestException);

      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ status: 'DRAFT', learning_mode: 'BRANCHING_STUDY', lecturer_id: 'lect-1', is_active: true }],
        })
        .mockResolvedValueOnce({
          rows: [{ id: 'case-br', status: 'DRAFT', learning_mode: 'BRANCHING_STUDY', max_attempts: 3, lecturer_id: 'lect-1' }],
        })
        .mockResolvedValueOnce({ rows: [] });
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({}) // UPDATE cases SET max_attempts = $1
        .mockResolvedValueOnce({}); // COMMIT

      const updated = await service.updateCase('case-br', 'lect-1', { maxAttempts: 3 });
      expect(updated.max_attempts).toBe(3);
      expect(mockDbClient.query).toHaveBeenCalledWith(
        expect.stringContaining('max_attempts = $1'),
        [3, 'case-br'],
      );
    });
  });

  describe('Spec 025 (E4, E6): dueAt and latePolicy persistence, read normalization & version cloning', () => {
    it('persists dueAt & latePolicy on updateCase, allows clearing dueAt with null, and rejects invalid timestamps/policies', async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ status: 'DRAFT', learning_mode: 'BRANCHING_STUDY', lecturer_id: 'lect-1', is_active: true }],
      });
      await expect(
        service.updateCase('case-1', 'lect-1', { dueAt: 'not-a-timestamp' }),
      ).rejects.toThrow(BadRequestException);

      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ status: 'DRAFT', learning_mode: 'REVIEW_STUDY', lecturer_id: 'lect-1', is_active: true }],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'case-rv',
              status: 'DRAFT',
              learning_mode: 'REVIEW_STUDY',
              due_at: '2026-12-25T16:59:00.000Z',
              late_policy: 'CLOSE_AFTER_DEADLINE',
              lecturer_id: 'lect-1',
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] });
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ status: 'DRAFT', learning_mode: 'REVIEW_STUDY', is_active: true }],
        }) // FOR UPDATE OF c
        .mockResolvedValueOnce({}) // UPDATE cases
        .mockResolvedValueOnce({}); // COMMIT

      const updated = await service.updateCase('case-rv', 'lect-1', {
        dueAt: '2026-12-25T16:59:00.000Z',
        latePolicy: 'CLOSE_AFTER_DEADLINE',
      });
      expect(updated).toMatchObject({
        dueAt: '2026-12-25T16:59:00.000Z',
        due_at: '2026-12-25T16:59:00.000Z',
        latePolicy: 'CLOSE_AFTER_DEADLINE',
        late_policy: 'CLOSE_AFTER_DEADLINE',
      });
    });

    it('copies due_at and late_policy when cloning a PUBLISHED case into a new DRAFT version', async () => {
      const srcId = '99999999-9999-4999-8999-999999999901';
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ id: srcId, case_group_id: srcId, lecturer_id: 'lect-1', is_active: true }],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              id: srcId,
              case_group_id: srcId,
              course_id: 'c-1',
              status: 'PUBLISHED',
              version: 1,
              learning_mode: 'REVIEW_STUDY',
              title: 'Deadline Case',
              description: 'Desc',
              due_at: '2026-12-30T10:00:00.000Z',
              late_policy: 'CLOSE_AFTER_DEADLINE',
              context_text: 'Ctx',
              problem_text: 'Prob',
              lecturer_id: 'lect-1',
              is_active: true,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ id: srcId, version: 1, status: 'PUBLISHED' }] })
        .mockResolvedValueOnce({}) // INSERT INTO cases
        .mockResolvedValueOnce({}); // COMMIT
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'cloned-v2',
              version: 2,
              status: 'DRAFT',
              learning_mode: 'REVIEW_STUDY',
              due_at: '2026-12-30T10:00:00.000Z',
              late_policy: 'CLOSE_AFTER_DEADLINE',
              lecturer_id: 'lect-1',
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] });

      const cloned = await service.createCaseVersion(srcId, 'lect-1');
      const insertArgs = mockDbClient.query.mock.calls.find(([sql]: [string]) =>
        String(sql).includes('INSERT INTO cases'),
      )![1];
      expect(insertArgs).toContain('2026-12-30T10:00:00.000Z');
      expect(insertArgs).toContain('CLOSE_AFTER_DEADLINE');
      expect(cloned).toMatchObject({
        dueAt: '2026-12-30T10:00:00.000Z',
        latePolicy: 'CLOSE_AFTER_DEADLINE',
      });
    });
  });

  describe('Phase 4 Wave 1 (PX-C): Per-case RAG grounding persistence & retrieval + versions_count', () => {
    const CHUNK_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

    it('records materialIds, sourceChunkIds, topicHint, provider, and model in CASE_GENERATED audit meta', async () => {
      mockAiClientService.generateCase.mockResolvedValueOnce({
        title: 'Grounded Review Case',
        description: 'Grounded description',
        context_text: 'Grounded context from course document chunks.',
        problem_text: 'Grounded analytical question.',
        source_chunks: [CHUNK_A],
        provider: 'gemini',
        model: 'gemini-3.5-flash',
      });

      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lect-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', lecturer_id: 'lect-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'mat-1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 2, indexed_chunk_count: 2 }],
        })
        .mockResolvedValueOnce({
          rows: [{ id: 'case-g1', status: 'DRAFT', learning_mode: 'REVIEW_STUDY', lecturer_id: 'lect-1', versions_count: 1 }],
        })
        .mockResolvedValueOnce({ rows: [] });

      mockDbClient.query
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce({ rows: [{ id: 'req-g1' }] })
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce({ rows: [{ is_active: true }] })
        .mockResolvedValueOnce({ rows: [{ id: CHUNK_A }] });

      await service.generateCase('course-1', 'lect-1', {
        learningMode: 'REVIEW_STUDY',
        materialIds: ['mat-1'],
        topicHint: '  Liquidity stress  ',
      });

      expect(mockAuditService.record).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'CASE_GENERATED',
          outcome: 'SUCCESS',
          meta: expect.objectContaining({
            materialIds: ['mat-1'],
            sourceChunkIds: [CHUNK_A],
            topicHint: 'Liquidity stress',
            provider: 'gemini',
            model: 'gemini-3.5-flash',
          }),
        }),
      );
    });

    it('exposes grounding and versions_count to LECTURER and ADMIN with fallback, and NEVER exposes grounding to STUDENT', async () => {
      const groundingPayload = {
        tracked: true,
        materialIds: ['mat-1'],
        sourceChunks: [
          {
            chunkId: CHUNK_A,
            materialId: 'mat-1',
            fileName: 'syllabus.pdf',
            chunkIndex: 0,
            pageNumber: 2,
            chunkText: 'Liquidity coverage ratio requirements...',
          },
        ],
        provider: 'gemini',
        model: 'gemini-3.5-flash',
        generatedAt: '2026-12-07T10:00:00.000Z',
      };

      mockDbService.query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'case-g1',
              status: 'PUBLISHED',
              learning_mode: 'REVIEW_STUDY',
              lecturer_id: 'lect-1',
              versions_count: 2,
              grounding_json: groundingPayload,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] });

      const lectRes = await service.getCaseById('case-g1', 'LECTURER', 'lect-1');
      expect(lectRes.grounding).toEqual(groundingPayload);
      expect(lectRes.versions_count).toBe(2);
      expect((lectRes as any).grounding_json).toBeUndefined();
      const lectSql = mockDbService.query.mock.calls[0][0] as string;
      expect(lectSql).toContain("event_type = 'CASE_GENERATED'");
      expect(lectSql).toContain('AS grounding_json');
      expect(lectSql).toContain('AS versions_count');

      // Fallback when grounding_json is null (e.g. manual REVIEW_STUDY case)
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: 'case-manual', status: 'DRAFT', learning_mode: 'REVIEW_STUDY', lecturer_id: 'lect-1', grounding_json: null }],
        })
        .mockResolvedValueOnce({ rows: [] });

      const fallbackRes = await service.getCaseById('case-manual', 'ADMIN', 'admin-1');
      expect(fallbackRes.grounding).toEqual({
        tracked: false,
        materialIds: [],
        sourceChunks: [],
        model: null,
        generatedAt: null,
      });

      // STUDENT strictly masked (INV-01 / P0-SEC-02)
      mockDbService.query.mockResolvedValueOnce({
        rows: [
          {
            id: 'case-g1',
            title: 'Published Case',
            description: 'Desc',
            course_id: 'course-1',
            status: 'PUBLISHED',
            learning_mode: 'REVIEW_STUDY',
            grounding_json: groundingPayload,
            versions_count: 2,
          },
        ],
      });
      const stuRes = await service.getCaseById('case-g1', 'STUDENT', 'stu-1');
      expect((stuRes as any).grounding).toBeUndefined();
      expect((stuRes as any).grounding_json).toBeUndefined();
      expect((stuRes as any).versions_count).toBeUndefined();
    });
  });

  describe('V17 deterministic option_index lifecycle (zero ctid)', () => {
    it('persists contiguous 0..N-1 option_index on AI generateCase and uses option_index ordering on getCaseById', async () => {
      mockAiClientService.generateCase.mockResolvedValue({
        title: 'Ordered Case',
        root_node_index: 0,
        source_chunks: ['11111111-1111-4111-8111-111111111101'],
        nodes: [
          {
            situation: 'Root',
            options: [
              { text: 'First', consequence: 'C1', next_node_index: 1 },
              { text: 'Second', consequence: 'C2', next_node_index: 1 },
              { text: 'Third', consequence: 'C3', next_node_index: 1 },
            ],
          },
          { situation: 'End', options: [] },
        ],
      });
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'lect-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'course-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: 'm1', course_id: 'course-1', processing_status: 'COMPLETED', chunk_count: 1, indexed_chunk_count: 1 }],
        })
        .mockResolvedValueOnce({ rows: [{ id: 'case-ord', status: 'DRAFT', lecturer_id: 'lect-1' }] })
        .mockResolvedValueOnce({ rows: [{ id: 'n-root', node_index: 0 }] })
        .mockResolvedValueOnce({ rows: [] });
      mockDbClient.query
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce({ rows: [{ id: 'req-ord' }] })
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce(undefined)
        .mockResolvedValueOnce({ rows: [{ is_active: true }] })
        .mockResolvedValueOnce({ rows: [{ id: '11111111-1111-4111-8111-111111111101' }] });

      await service.generateCase('course-1', 'lect-1', { materialIds: ['m1'] });

      const optInserts = mockDbClient.query.mock.calls.filter(([q]: [string]) =>
        String(q).includes('INSERT INTO case_options'),
      );
      expect(optInserts).toHaveLength(3);
      expect(optInserts.map(([, p]: [string, any[]]) => p[5])).toEqual([0, 1, 2]);

      const getOptionsSql = mockDbService.query.mock.calls.find(([q]: [string]) =>
        String(q).includes('SELECT * FROM case_options'),
      )![0] as string;
      expect(getOptionsSql).toContain('ORDER BY node_id ASC, option_index ASC NULLS LAST, id ASC');
      expect(getOptionsSql).not.toContain('ctid');
    });

    it('reorders kept options and newly added options to contiguous 0..M-1 in updateCaseNode while preserving option IDs', async () => {
      const R = '00000000-0000-4000-8000-000000000011';
      const E1 = '00000000-0000-4000-8000-000000000012';
      const E2 = '00000000-0000-4000-8000-000000000013';
      const OPT_A = '00000000-0000-4000-8000-0000000000b1';
      const OPT_B = '00000000-0000-4000-8000-0000000000b2';
      const writes: Array<{ kind: string; id: string; idx: number }> = [];
      let rows = [
        { id: OPT_A, node_id: R, next_node_id: E1, option_index: 0 },
        { id: OPT_B, node_id: R, next_node_id: E2, option_index: 1 },
      ];
      mockDbClient.query.mockImplementation(async (q: string, params: any[] = []) => {
        if (q.startsWith('UPDATE case_options')) {
          writes.push({ kind: 'UPDATE', id: params[3], idx: params[5] });
          rows = rows.map((r) => (r.id === params[3] ? { ...r, next_node_id: params[2], option_index: params[5] } : r));
        }
        if (q.startsWith('INSERT INTO case_options')) {
          writes.push({ kind: 'INSERT', id: params[0], idx: params[5] });
          rows = [...rows, { id: params[0], node_id: params[1], next_node_id: params[4], option_index: params[5] }];
        }
        if (q.startsWith('SELECT next_node_id FROM case_options')) return { rows: rows.filter((r) => r.node_id === params[0]) };
        if (q.includes('FROM cases c')) {
          return { rows: [{ status: 'DRAFT', learning_mode: 'BRANCHING_STUDY', root_node_id: R, lecturer_id: 'lect-1', is_active: true }] };
        }
        if (q.startsWith('SELECT id FROM case_nodes')) return { rows: [{ id: R }, { id: E1 }, { id: E2 }] };
        if (q.includes('FROM case_options o')) return { rows: [...rows] };
        return { rows: [], rowCount: 1 };
      });
      jest.spyOn(service, 'getCaseById').mockResolvedValue({ id: 'case-1' } as never);

      await service.updateCaseNode('case-1', R, 'lect-1', {
        situation: 'Swapped and extended',
        options: [
          { id: OPT_B, text: 'Was B now A', consequence: 'C-B', nextNodeId: E2 },
          { text: 'Inserted middle B', consequence: 'C-New', nextNodeId: E1 },
          { id: OPT_A, text: 'Was A now C', consequence: 'C-A', nextNodeId: E1 },
        ],
      });

      expect(writes).toHaveLength(3);
      expect(writes[0]).toEqual({ kind: 'UPDATE', id: OPT_B, idx: 0 });
      expect(writes[1].kind).toBe('INSERT');
      expect(writes[1].idx).toBe(1);
      expect(writes[2]).toEqual({ kind: 'UPDATE', id: OPT_A, idx: 2 });
    });

    it('initializes contiguous 0..N-1 option_index on new DRAFT in createCaseVersion without mutating historical NULL source', async () => {
      const srcId = '30000000-0000-4000-8000-000000000099';
      const oldRoot = '31000000-0000-4000-8000-000000000001';
      const oldEnd = '31000000-0000-4000-8000-000000000002';
      mockDbClient.query
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [{ id: srcId, case_group_id: srcId, lecturer_id: 'lect-1', is_active: true }] })
        .mockResolvedValueOnce({
          rows: [{ id: srcId, case_group_id: srcId, course_id: 'c1', status: 'PUBLISHED', version: 1, learning_mode: 'BRANCHING_STUDY', title: 'Hist', description: 'D', root_node_id: oldRoot, lecturer_id: 'lect-1', is_active: true }],
        })
        .mockResolvedValueOnce({ rows: [{ id: srcId, version: 1, status: 'PUBLISHED' }] })
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          rows: [
            { id: oldRoot, situation: 'Root', is_terminal: false, node_index: 0 },
            { id: oldEnd, situation: 'End', is_terminal: true, node_index: 1 },
          ],
        })
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({
          rows: [
            { id: 'opt-legacy-1', node_id: oldRoot, option_text: 'Legacy 1', consequence: 'C1', next_node_id: oldEnd, option_index: null },
            { id: 'opt-legacy-2', node_id: oldRoot, option_text: 'Legacy 2', consequence: 'C2', next_node_id: oldEnd, option_index: null },
          ],
        })
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({});

      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'cloned-v2', status: 'DRAFT', version: 2, learning_mode: 'BRANCHING_STUDY', lecturer_id: 'lect-1' }] })
        .mockResolvedValueOnce({ rows: [] });

      await service.createCaseVersion(srcId, 'lect-1');

      const allClientSql = mockDbClient.query.mock.calls.map(([q]: [string]) => String(q));
      expect(allClientSql.some((q) => q.includes('UPDATE case_options'))).toBe(false);
      const clonedOptInserts = mockDbClient.query.mock.calls.filter(([q]: [string]) =>
        String(q).includes('INSERT INTO case_options'),
      );
      expect(clonedOptInserts).toHaveLength(2);
      expect(clonedOptInserts.map(([, p]: [string, any[]]) => p[5])).toEqual([0, 1]);
    });
  });
});
