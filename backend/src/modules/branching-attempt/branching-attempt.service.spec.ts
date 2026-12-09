import { Test, TestingModule } from '@nestjs/testing';
import { BranchingAttemptService } from './branching-attempt.service';
import { DatabaseService } from '../../common/database/database.service';
import {
  ForbiddenException,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

describe('BranchingAttemptService', () => {
  let service: BranchingAttemptService;

  const mockDbClient = {
    query: jest.fn(),
    release: jest.fn(),
  };

  const mockDbService = {
    getClient: jest.fn().mockResolvedValue(mockDbClient),
    query: jest.fn(),
  };

  beforeEach(async () => {
    mockDbClient.query.mockReset();
    mockDbService.query.mockReset();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BranchingAttemptService,
        { provide: DatabaseService, useValue: mockDbService },
      ],
    }).compile();

    service = module.get<BranchingAttemptService>(BranchingAttemptService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('startAttempt (G)', () => {
    it('should throw ForbiddenException if studentId is missing or invalid', async () => {
      await expect(service.startAttempt('case-1', '')).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException if case does not exist and roll back', async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [{ id: 'student-1' }] }); // resolveStudent
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({ rows: [] }); // case lookup FOR UPDATE

      await expect(service.startAttempt('non-existent-case', 'student-1')).rejects.toThrow(
        NotFoundException,
      );
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbClient.release).toHaveBeenCalled();
    });

    it('should throw ForbiddenException if case is not PUBLISHED and roll back', async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [{ id: 'student-1' }] }); // resolveStudent
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ id: 'case-1', status: 'DRAFT', learning_mode: 'BRANCHING_STUDY', root_node_id: 'n-1' }],
        });

      await expect(service.startAttempt('case-1', 'student-1')).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbClient.release).toHaveBeenCalled();
    });

    it('should lock case FOR UPDATE, create attempt inside transaction and commit', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'student-1' }] }) // resolveStudent
        // getAttempt queries:
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'attempt-2',
              case_id: 'case-1',
              student_id: 'student-1',
              attempt_number: 2,
              current_node_id: 'n-1',
              outcome_node_id: null,
              is_completed: false,
              reflection_status: 'NOT_STARTED',
              case_title: 'Business Case',
              case_status: 'PUBLISHED',
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] }) // steps
        .mockResolvedValueOnce({ rows: [{ id: 'n-1', situation: 'Situation 1', is_terminal: false, node_index: 0 }] }) // current node
        .mockResolvedValueOnce({ rows: [{ id: 'opt-1', text: 'Option A' }] }); // current node options

      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ id: 'case-1', status: 'PUBLISHED', learning_mode: 'BRANCHING_STUDY', root_node_id: 'n-1' }],
        }) // SELECT ... FOR UPDATE
        .mockResolvedValueOnce({ rows: [{ is_terminal: false, option_count: 2 }] }) // coherent root
        .mockResolvedValueOnce({ rows: [{ max_num: '1' }] }) // MAX(attempt_number)
        .mockResolvedValueOnce({ rows: [] }) // INSERT
        .mockResolvedValueOnce({}); // COMMIT

      const result = await service.startAttempt('case-1', 'student-1');
      expect(result).toBeDefined();
      expect(result.attemptNumber).toBe(2);
      expect(result.isCompleted).toBe(false);
      expect(result.currentNode.options[0].next_node_id).toBeUndefined();
      expect(mockDbClient.query).toHaveBeenCalledWith('BEGIN');
      expect(mockDbClient.query).toHaveBeenCalledWith(
        expect.stringContaining('FOR UPDATE'),
        ['case-1'],
      );
      expect(mockDbClient.query).toHaveBeenCalledWith('COMMIT');
      expect(mockDbClient.release).toHaveBeenCalled();
    });

    it('maps 23505 on uq_branching_attempt_number to 409 ConflictException with ROLLBACK', async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [{ id: 'student-1' }] });
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ id: 'case-1', status: 'PUBLISHED', learning_mode: 'BRANCHING_STUDY', root_node_id: 'n-1' }],
        })
        .mockResolvedValueOnce({ rows: [{ is_terminal: false, option_count: 2 }] }) // coherent root
        .mockResolvedValueOnce({ rows: [{ max_num: '0' }] })
        .mockRejectedValueOnce({ code: '23505', constraint: 'uq_branching_attempt_number' });

      await expect(service.startAttempt('case-1', 'student-1')).rejects.toThrow(ConflictException);
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbClient.release).toHaveBeenCalled();
    });
  });

  describe('getAttempt & Data Masking (P0-SEC-02, P0-DATA-04)', () => {
    it('should throw ForbiddenException if student does not own attempt', async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: 'att-1', student_id: 'student-owner' }],
      });

      await expect(service.getAttempt('att-1', 'intruder-student')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should hide consequences and next_node_id while attempt is in progress', async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'att-1',
              student_id: 'student-1',
              case_status: 'PUBLISHED',
              is_completed: false,
              current_node_id: 'n-2',
            },
          ],
        }) // attempt
        .mockResolvedValueOnce({
          rows: [
            {
              reasoning_id: 'r-1',
              node_id: 'n-1',
              selected_option_id: 'opt-1',
              option_text: 'Option 1',
              consequence: 'Secret consequence',
              next_node_id: 'n-2',
              situation: 'Situation 1',
            },
          ],
        }) // steps
        .mockResolvedValueOnce({
          rows: [{ id: 'n-2', situation: 'Sit 2', is_terminal: false, node_index: 1 }],
        }) // current node
        .mockResolvedValueOnce({
          rows: [{ id: 'opt-2', text: 'Option 2' }],
        }); // options

      const result = await service.getAttempt('att-1', 'student-1');
      expect(result.steps[0].consequence).toBeUndefined();
      expect(result.steps[0].otherOptions).toEqual([]);
      expect(result.currentNode.options[0].next_node_id).toBeUndefined();
    });

    it('should reveal consequences when attempt is completed (REVIEW phase)', async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'att-1',
              student_id: 'student-1',
              case_status: 'PUBLISHED',
              is_completed: true,
              outcome_node_id: 'n-3',
            },
          ],
        }) // attempt
        .mockResolvedValueOnce({
          rows: [
            {
              reasoning_id: 'r-1',
              node_id: 'n-1',
              selected_option_id: 'opt-1',
              option_text: 'Option 1',
              consequence: 'Revealed consequence',
              next_node_id: 'n-2',
              situation: 'Situation 1',
            },
          ],
        }) // steps
        .mockResolvedValueOnce({
          rows: [{ id: 'opt-alt', text: 'Alternative Option' }],
        }) // otherOptions in review phase
        .mockResolvedValueOnce({
          rows: [{ id: 'n-3', situation: 'Outcome Sit', is_terminal: true }],
        }); // outcomeNode

      const result = await service.getAttempt('att-1', 'student-1');
      expect(result.steps[0].consequence).toBe('Revealed consequence');
      expect(result.steps[0].otherOptions.length).toBe(1);
    });
  });

  describe('chooseOption (P0-DATA-04 with FOR UPDATE transaction)', () => {
    it('should throw ForbiddenException if student does not own attempt', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ id: 'att-1', student_id: 'owner-student', is_completed: false }],
        }); // FOR UPDATE

      await expect(
        service.chooseOption('att-1', 'intruder-student', { nodeId: 'n-1', selectedOptionId: 'opt-1' }),
      ).rejects.toThrow(ForbiddenException);

      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
    });

    it('should throw BadRequestException if attempt is already completed', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ id: 'att-1', student_id: 'student-1', is_completed: true }],
        }) // FOR UPDATE
        .mockResolvedValueOnce({ rows: [{ status: 'PUBLISHED' }] }) // INV-01: case FOR SHARE;

      await expect(
        service.chooseOption('att-1', 'student-1', { nodeId: 'n-1', selectedOptionId: 'opt-1' }),
      ).rejects.toThrow(BadRequestException);

      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
    });

    it('should throw BadRequestException if submitted nodeId does not match current_node_id', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ id: 'att-1', student_id: 'student-1', is_completed: false, current_node_id: 'n-2' }],
        }) // FOR UPDATE
        .mockResolvedValueOnce({ rows: [{ status: 'PUBLISHED' }] }) // INV-01: case FOR SHARE;

      await expect(
        service.chooseOption('att-1', 'student-1', { nodeId: 'n-wrong', selectedOptionId: 'opt-1' }),
      ).rejects.toThrow(BadRequestException);

      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
    });

    it('should execute FOR UPDATE transaction and advance node', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ id: 'att-1', student_id: 'student-1', current_node_id: 'n-1', is_completed: false }],
        }) // SELECT ... FOR UPDATE
        .mockResolvedValueOnce({ rows: [{ status: 'PUBLISHED' }] }) // INV-01: case FOR SHARE
        .mockResolvedValueOnce({ rows: [{ is_terminal: false, option_count: 2 }] }) // coherent current
        .mockResolvedValueOnce({
          rows: [{ id: 'opt-1', option_text: 'Choice A', consequence: 'Cons A', next_node_id: 'n-2' }],
        }) // option check
        .mockResolvedValueOnce({}) // INSERT student_reasoning
        .mockResolvedValueOnce({ rows: [{ is_terminal: false, option_count: 2 }] }) // next node terminal check
        .mockResolvedValueOnce({}) // UPDATE attempt current_node_id
        .mockResolvedValueOnce({}); // COMMIT

      // getAttempt mock calls:
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: 'att-1', student_id: 'student-1', case_status: 'PUBLISHED', current_node_id: 'n-2', is_completed: false }],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: 'n-2', situation: 'Next Sit', is_terminal: false }] })
        .mockResolvedValueOnce({ rows: [] });

      const res = await service.chooseOption('att-1', 'student-1', {
        nodeId: 'n-1',
        selectedOptionId: 'opt-1',
      });

      expect(res).toBeDefined();
      expect(mockDbClient.query).toHaveBeenCalledWith('BEGIN');
      expect(mockDbClient.query).toHaveBeenCalledWith(
        'SELECT * FROM branching_attempts WHERE id = $1 FOR UPDATE',
        ['att-1'],
      );
      expect(mockDbClient.query).toHaveBeenCalledWith('COMMIT');
    });

    it('H: rejects cross-case or missing next_node_id with 400 and rolls back', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ id: 'att-1', case_id: 'case-1', student_id: 'student-1', current_node_id: 'n-1', is_completed: false }],
        })
        .mockResolvedValueOnce({ rows: [{ status: 'PUBLISHED' }] }) // INV-01: case FOR SHARE
        .mockResolvedValueOnce({ rows: [{ is_terminal: false, option_count: 2 }] }) // coherent current
        .mockResolvedValueOnce({
          rows: [{ id: 'opt-1', option_text: 'Choice A', consequence: 'Cons A', next_node_id: 'n-other-case' }],
        })
        .mockResolvedValueOnce({}) // INSERT student_reasoning
        .mockResolvedValueOnce({ rows: [] }); // next node not in attempt's case

      await expect(
        service.chooseOption('att-1', 'student-1', { nodeId: 'n-1', selectedOptionId: 'opt-1' }),
      ).rejects.toThrow(BadRequestException);
      expect(mockDbClient.query).toHaveBeenCalledWith(
        expect.stringContaining('WHERE n.id = $1 AND n.case_id = $2'),
        ['n-other-case', 'case-1'],
      );
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbClient.query).not.toHaveBeenCalledWith('COMMIT');
    });

    it('H: rejects null target without a fake outcome and rolls back', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ id: 'att-1', case_id: 'case-1', student_id: 'student-1', current_node_id: 'n-1', is_completed: false }],
        })
        .mockResolvedValueOnce({ rows: [{ status: 'PUBLISHED' }] }) // INV-01: case FOR SHARE
        .mockResolvedValueOnce({ rows: [{ is_terminal: false, option_count: 2 }] }) // coherent current
        .mockResolvedValueOnce({
          rows: [{ id: 'opt-null', option_text: 'End here', consequence: 'Terminal path', next_node_id: null }],
        })
        .mockResolvedValueOnce({}) // INSERT student_reasoning
        .mockResolvedValueOnce({}) // UPDATE branching_attempts
        .mockResolvedValueOnce({}); // COMMIT

      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: 'att-1', student_id: 'student-1', case_status: 'PUBLISHED', current_node_id: 'n-1', outcome_node_id: 'n-1', is_completed: true }],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: 'n-1', situation: 'Sit 1', is_terminal: false }] });

      await expect(service.chooseOption('att-1', 'student-1', { nodeId: 'n-1', selectedOptionId: 'opt-null' })).rejects.toThrow(BadRequestException);
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbClient.query).not.toHaveBeenCalledWith('COMMIT');
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('UPDATE branching_attempts'), expect.anything());
    });
  });

  describe('saveRetrospectiveReasoning (I)', () => {
    it('should throw ForbiddenException if student does not own attempt', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ student_id: 'owner-student', is_completed: true }],
        }); // FOR UPDATE

      await expect(
        service.saveRetrospectiveReasoning('att-1', 'intruder-student', { nodeId: 'n-1', reasoningText: 'My reasoning' }),
      ).rejects.toThrow(ForbiddenException);

      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
    });

    it('I: rejects retrospective reasoning with 400 when attempt is not completed', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ student_id: 'student-1', is_completed: false }],
        }) // FOR UPDATE
        .mockResolvedValueOnce({ rows: [{ status: 'PUBLISHED' }] }) // INV-01: case FOR SHARE;

      await expect(
        service.saveRetrospectiveReasoning('att-1', 'student-1', { nodeId: 'n-1', reasoningText: 'My reasoning' }),
      ).rejects.toThrow(new BadRequestException('Retrospective reasoning is available only after the attempt is completed'));

      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbClient.query).not.toHaveBeenCalledWith('COMMIT');
    });

    it('should save retrospective reasoning inside transaction', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ student_id: 'student-1', is_completed: true }],
        }) // FOR UPDATE
        .mockResolvedValueOnce({ rows: [{ status: 'PUBLISHED' }] }) // INV-01: case FOR SHARE
        .mockResolvedValueOnce({
          rows: [{ id: 'reasoning-1' }],
        }) // check reasoning exists
        .mockResolvedValueOnce({}) // UPDATE student_reasoning
        .mockResolvedValueOnce({}); // COMMIT

      const res = await service.saveRetrospectiveReasoning('att-1', 'student-1', {
        nodeId: 'n-1',
        reasoningText: 'Because it was the most viable strategy',
      });

      expect(res.status).toBe('SAVED');
      expect(mockDbClient.query).toHaveBeenCalledWith('COMMIT');
    });
  });

  describe('submitReflection', () => {
    it('should throw BadRequestException if attempt is not completed', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ student_id: 'student-1', is_completed: false, reflection_status: 'NOT_STARTED' }],
        })
        .mockResolvedValueOnce({ rows: [{ status: 'PUBLISHED' }] }) // INV-01: case FOR SHARE;

      await expect(
        service.submitReflection('att-1', 'student-1', { reflectionText: 'Reflection text' }),
      ).rejects.toThrow(BadRequestException);

      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
    });

    it('should throw BadRequestException if reflection is already submitted', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ student_id: 'student-1', is_completed: true, reflection_status: 'SUBMITTED' }],
        })
        .mockResolvedValueOnce({ rows: [{ status: 'PUBLISHED' }] }) // INV-01: case FOR SHARE;

      await expect(
        service.submitReflection('att-1', 'student-1', { reflectionText: 'New overwrite' }),
      ).rejects.toThrow(BadRequestException);

      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
    });

    it('should successfully submit reflection and commit transaction', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ student_id: 'student-1', is_completed: true, reflection_status: 'NOT_STARTED' }],
        })
        .mockResolvedValueOnce({ rows: [{ status: 'PUBLISHED' }] }) // INV-01: case FOR SHARE
        .mockResolvedValueOnce({}) // UPDATE reflection
        .mockResolvedValueOnce({}); // COMMIT

      const res = await service.submitReflection('att-1', 'student-1', {
        reflectionText: 'Deep retrospective insights',
      });

      expect(res.reflectionStatus).toBe('SUBMITTED');
      expect(mockDbClient.query).toHaveBeenCalledWith('COMMIT');
    });
  });
  describe('INV-01 for existing attempts (D5, PO 2026-11-27)', () => {
    // A case with attempts cannot leave PUBLISHED (CaseService); these guard older data and any future path.
    const notPublished = { rows: [{ status: 'DRAFT' }] };

    it('getAttempt: the owner student gets 403 when the case is not PUBLISHED', async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: 'att-1', student_id: 'student-1', case_status: 'DRAFT', is_completed: true }],
      });
      await expect(service.getAttempt('att-1', 'student-1')).rejects.toThrow(
        new ForbiddenException('This case is not published'),
      );
      expect(mockDbService.query).toHaveBeenCalledTimes(1); // no steps or node text read
    });

    it('getAttempt: ownership is checked before the case status (no status leak to other students)', async () => {
      mockDbService.query.mockResolvedValueOnce({
        rows: [{ id: 'att-1', student_id: 'student-owner', case_status: 'DRAFT' }],
      });
      await expect(service.getAttempt('att-1', 'intruder')).rejects.toThrow(
        new ForbiddenException('You do not have permission to view this attempt'),
      );
    });

    it('getAttempt: the lecturer view is not blocked by the student-only rule', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'att-1', student_id: 's', case_status: 'DRAFT', is_completed: true }] })
        .mockResolvedValueOnce({ rows: [] }); // steps
      await expect(service.getAttempt('att-1', undefined, true)).resolves.toMatchObject({ id: 'att-1' });
    });

    it('chooseOption: 403 and ROLLBACK when the case is not PUBLISHED; the case row is read FOR SHARE', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ id: 'att-1', case_id: 'case-1', student_id: 'student-1', current_node_id: 'n-1', is_completed: false }],
        })
        .mockResolvedValueOnce(notPublished);
      await expect(
        service.chooseOption('att-1', 'student-1', { nodeId: 'n-1', selectedOptionId: 'opt-1' }),
      ).rejects.toThrow(new ForbiddenException('This case is not published'));
      expect(mockDbClient.query).toHaveBeenCalledWith(
        expect.stringMatching(/SELECT status[\s\S]*FROM cases[\s\S]*WHERE id = \$1[\s\S]*FOR SHARE/),
        ['case-1'],
      );
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbClient.query).not.toHaveBeenCalledWith('COMMIT');
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('INSERT INTO student_reasoning'), expect.anything());
    });

    it('saveRetrospectiveReasoning: 403 and ROLLBACK when the case is not PUBLISHED', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [{ student_id: 'student-1', case_id: 'case-1', is_completed: true }] })
        .mockResolvedValueOnce(notPublished);
      await expect(
        service.saveRetrospectiveReasoning('att-1', 'student-1', { nodeId: 'n-1', reasoningText: 'x' }),
      ).rejects.toThrow(new ForbiddenException('This case is not published'));
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('UPDATE student_reasoning'), expect.anything());
    });

    it('submitReflection: 403 and ROLLBACK when the case is not PUBLISHED', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({})
        .mockResolvedValueOnce({ rows: [{ student_id: 'student-1', case_id: 'case-1', is_completed: true, reflection_status: 'NOT_STARTED' }] })
        .mockResolvedValueOnce(notPublished);
      await expect(
        service.submitReflection('att-1', 'student-1', { reflectionText: 'x' }),
      ).rejects.toThrow(new ForbiddenException('This case is not published'));
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
      expect(mockDbClient.query).not.toHaveBeenCalledWith(expect.stringContaining('UPDATE branching_attempts'), expect.anything());
    });

    it('getAttemptsByCase: lists attempts only of a PUBLISHED case', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'student-1' }] }) // resolveStudent
        .mockResolvedValueOnce({ rows: [] });
      await service.getAttemptsByCase('case-1', 'student-1');
      expect(mockDbService.query).toHaveBeenLastCalledWith(
        expect.stringContaining("c.status = 'PUBLISHED'"),
        ['case-1', 'student-1'],
      );
    });
  });

  describe('Spec 024 (C3, C4, C5/BE-A02, BE-A09)', () => {
    it('C4: startAttempt rejects with 409 MAX_ATTEMPTS_REACHED when total_count >= max_attempts', async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [{ id: 'student-1' }] });
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'case-1',
              status: 'PUBLISHED',
              learning_mode: 'BRANCHING_STUDY',
              root_node_id: 'n-1',
              max_attempts: 2,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ is_terminal: false, option_count: 2 }] })
        .mockResolvedValueOnce({ rows: [{ total_count: 2, max_num: '2' }] });

      try {
        await service.startAttempt('case-1', 'student-1');
        fail('Expected ConflictException');
      } catch (err: any) {
        expect(err).toBeInstanceOf(ConflictException);
        expect(err.getResponse()).toMatchObject({
          code: 'MAX_ATTEMPTS_REACHED',
          maxAttempts: 2,
        });
      }
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
    });

    it('BE-A09: saveRetrospectiveReasoning rejects with 409 REASONING_LOCKED_AFTER_REFLECTION after reflection SUBMITTED', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [
            {
              student_id: 'student-1',
              case_id: 'case-1',
              is_completed: true,
              reflection_status: 'SUBMITTED',
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ status: 'PUBLISHED' }] });

      try {
        await service.saveRetrospectiveReasoning('att-1', 'student-1', {
          nodeId: 'n-1',
          reasoningText: 'Attempt to mutate after reflection',
        });
        fail('Expected ConflictException');
      } catch (err: any) {
        expect(err).toBeInstanceOf(ConflictException);
        expect(err.getResponse()).toMatchObject({
          code: 'REASONING_LOCKED_AFTER_REFLECTION',
        });
      }
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
    });

    it('C3: submitReflection rejects with 400 PIVOTAL_REASONING_REQUIRED when a pivotal step has empty reasoning', async () => {
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [
            {
              student_id: 'student-1',
              case_id: 'case-1',
              is_completed: true,
              reflection_status: 'NOT_STARTED',
              missing_pivotal_node_ids: ['node-piv-1'],
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ status: 'PUBLISHED' }] });

      try {
        await service.submitReflection('att-1', 'student-1', {
          reflectionText: 'Overall reflection before pivotal reasoning',
        });
        fail('Expected BadRequestException');
      } catch (err: any) {
        expect(err).toBeInstanceOf(BadRequestException);
        expect(err.getResponse()).toMatchObject({
          code: 'PIVOTAL_REASONING_REQUIRED',
          missingNodeIds: ['node-piv-1'],
        });
      }
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');
    });

    it('C5/BE-A02: getAttempt includes lecturerFeedback and step.isPivotal on completed attempts', async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'att-1',
              case_id: 'case-1',
              student_id: 'student-1',
              case_status: 'PUBLISHED',
              case_max_attempts: 3,
              is_completed: true,
              outcome_node_id: 'n-end',
              feedback_id: 'fb-1',
              feedback_lecturer_id: 'lect-1',
              feedback_lecturer_name: 'TS. Nguyễn Minh',
              feedback_text: 'Nhận xét chi tiết cho hành trình quyết định.',
              feedback_created_at: '2026-12-06T10:00:00.000Z',
              feedback_updated_at: '2026-12-06T10:00:00.000Z',
            },
          ],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              reasoning_id: 'r-1',
              node_id: 'n-1',
              selected_option_id: 'opt-1',
              option_text: 'Option 1',
              consequence: 'Consequence 1',
              is_pivotal: true,
              situation: 'Pivotal dilemma',
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] }) // otherOptions
        .mockResolvedValueOnce({ rows: [{ id: 'n-end', situation: 'Outcome', is_terminal: true }] });

      const res = await service.getAttempt('att-1', 'student-1');
      expect(res.maxAttempts).toBe(3);
      expect(res.steps[0].isPivotal).toBe(true);
      expect(res.lecturerFeedback).toEqual({
        id: 'fb-1',
        lecturerId: 'lect-1',
        lecturerName: 'TS. Nguyễn Minh',
        feedbackText: 'Nhận xét chi tiết cho hành trình quyết định.',
        createdAt: '2026-12-06T10:00:00.000Z',
        updatedAt: '2026-12-06T10:00:00.000Z',
      });
    });
  });

  describe('Spec 025 (E4, E6): CLOSE_AFTER_DEADLINE & ALLOW_LATE_WITH_TAG enforcement', () => {
    it('rejects startAttempt, chooseOption, and submitReflection with 403 DEADLINE_CLOSED when past due under CLOSE_AFTER_DEADLINE', async () => {
      mockDbService.query.mockResolvedValueOnce({ rows: [{ id: 'student-1' }] });
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'case-1',
              status: 'PUBLISHED',
              learning_mode: 'BRANCHING_STUDY',
              root_node_id: 'n-1',
              due_at: '2026-12-01T00:00:00.000Z',
              late_policy: 'CLOSE_AFTER_DEADLINE',
              is_past_due: true,
            },
          ],
        });

      await expect(service.startAttempt('case-1', 'student-1')).rejects.toMatchObject({
        response: expect.objectContaining({
          statusCode: 403,
          code: 'DEADLINE_CLOSED',
          dueAt: '2026-12-01T00:00:00.000Z',
        }),
      });
      expect(mockDbClient.query).toHaveBeenCalledWith('ROLLBACK');

      mockDbClient.query.mockReset();
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [{ id: 'att-1', student_id: 'student-1', case_id: 'case-1', is_completed: false, current_node_id: 'n-1' }],
        })
        .mockResolvedValueOnce({
          rows: [{ status: 'PUBLISHED', due_at: '2026-12-01T00:00:00.000Z', late_policy: 'CLOSE_AFTER_DEADLINE', is_past_due: true }],
        });

      await expect(
        service.chooseOption('att-1', 'student-1', { nodeId: 'n-1', selectedOptionId: 'opt-1' }),
      ).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'DEADLINE_CLOSED' }),
      });

      mockDbClient.query.mockReset();
      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [
            {
              student_id: 'student-1',
              case_id: 'case-1',
              is_completed: true,
              is_late: false,
              reflection_status: 'NOT_STARTED',
              missing_pivotal_node_ids: [],
            },
          ],
        })
        .mockResolvedValueOnce({
          rows: [{ status: 'PUBLISHED', due_at: '2026-12-01T00:00:00.000Z', late_policy: 'CLOSE_AFTER_DEADLINE', is_past_due: true }],
        });

      await expect(
        service.submitReflection('att-1', 'student-1', { reflectionText: 'Late reflection after closed deadline' }),
      ).rejects.toMatchObject({
        response: expect.objectContaining({ code: 'DEADLINE_CLOSED' }),
      });
    });

    it('allows late startAttempt under ALLOW_LATE_WITH_TAG and sets is_late = TRUE', async () => {
      mockDbService.query
        .mockResolvedValueOnce({ rows: [{ id: 'student-1' }] })
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'att-late-1',
              case_id: 'case-1',
              student_id: 'student-1',
              attempt_number: 1,
              current_node_id: 'n-1',
              is_completed: false,
              is_late: true,
              reflection_status: 'NOT_STARTED',
              case_title: 'Late Allowed Case',
              case_status: 'PUBLISHED',
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [{ id: 'n-1', situation: 'Root', is_terminal: false, node_index: 0 }] })
        .mockResolvedValueOnce({ rows: [{ id: 'opt-1', text: 'Opt A' }] });

      mockDbClient.query
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({
          rows: [
            {
              id: 'case-1',
              status: 'PUBLISHED',
              learning_mode: 'BRANCHING_STUDY',
              root_node_id: 'n-1',
              due_at: '2026-12-01T00:00:00.000Z',
              late_policy: 'ALLOW_LATE_WITH_TAG',
              is_past_due: true,
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [{ is_terminal: false, option_count: 2 }] })
        .mockResolvedValueOnce({ rows: [{ total_count: 0, max_num: '0' }] })
        .mockResolvedValueOnce({ rows: [] }) // INSERT
        .mockResolvedValueOnce({}); // COMMIT

      const started = await service.startAttempt('case-1', 'student-1');
      expect(started.isLate).toBe(true);
      const insertCall = mockDbClient.query.mock.calls.find(([sql]: [string]) =>
        String(sql).includes('INSERT INTO branching_attempts'),
      );
      expect(insertCall![1][5]).toBe(true);
    });
  });

  describe('V17 historical NULL vs authoritative selectedOptionIndex', () => {
    it('includes selectedOptionIndex only when o.option_index is a non-null number and never queries ctid', async () => {
      mockDbService.query
        .mockResolvedValueOnce({
          rows: [{ id: 'att-v17', student_id: 'stu-1', case_status: 'PUBLISHED', is_completed: true, outcome_node_id: null }],
        })
        .mockResolvedValueOnce({
          rows: [
            {
              reasoning_id: 'r-hist',
              node_id: 'n-hist',
              selected_option_id: 'opt-hist',
              option_text: 'Historical choice without stored order',
              selected_option_index: null,
              consequence: 'Hist consequence',
              situation: 'Hist sit',
            },
            {
              reasoning_id: 'r-new',
              node_id: 'n-new',
              selected_option_id: 'opt-new',
              option_text: 'Authoritative second choice',
              selected_option_index: 1,
              consequence: 'New consequence',
              situation: 'New sit',
            },
          ],
        })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });

      const res = await service.getAttempt('att-v17', 'stu-1');
      expect(res.steps[0].selectedOptionIndex).toBeUndefined();
      expect(res.steps[1].selectedOptionIndex).toBe(1);

      for (const [sql] of mockDbService.query.mock.calls) {
        expect(String(sql)).not.toContain('ctid');
      }
    });
  });
});
