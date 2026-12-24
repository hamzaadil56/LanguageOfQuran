import type {
  AssessmentStationDefinition,
  MissionAction,
  MissionDefinition,
  MissionState,
} from '../../models/mission';
import { getCurrentGateQuestion } from '../../models/mission';
import { toUrduDigits } from '../../shared/utils/numerals';

interface AssessmentViewModelParams {
  mission: MissionDefinition;
  state: MissionState;
  station: AssessmentStationDefinition;
  dispatch: (action: MissionAction) => void;
  onExit: () => void;
}

export function useAssessmentViewModel({
  mission,
  state,
  station,
  dispatch,
  onExit,
}: AssessmentViewModelParams) {
  const question = getCurrentGateQuestion(mission, state);
  const remediation = state.gate.showRemediation || !question;
  const submitted = state.gate.feedback !== null;
  const isLastQuestion =
    state.gate.questionIndex >= station.questions.length - 1;
  const questionProgress =
    ((state.gate.questionIndex + (submitted ? 1 : 0)) /
      station.questions.length) *
    100;

  const buttonLabel = remediation
    ? ''
    : submitted
    ? isLastQuestion
      ? 'نتیجہ دیکھیں'
      : 'اگلا سوال'
    : 'جواب دیں';

  const primaryAction = () => {
    dispatch({
      type: submitted ? 'NEXT_GATE_STEP' : 'SUBMIT_GATE_ANSWER',
    });
  };

  return {
    question,
    remediation,
    submitted,
    isLastQuestion,
    header: {
      title: 'عملی امتحان',
      stepLabel: remediation
        ? 'دوبارہ کوشش'
        : `سوال ${toUrduDigits(state.gate.questionIndex + 1)} از ${toUrduDigits(
            station.questions.length,
          )}`,
      progress: remediation ? 1 : questionProgress / 100,
    },
    primaryButton: {
      testID: submitted ? 'gate-next-button' : 'gate-submit-button',
      label: buttonLabel,
      disabled: !submitted && !state.gate.selectedOptionId,
      onPress: primaryAction,
    },
    actions: {
      selectOption: (optionId: string) =>
        dispatch({ type: 'SELECT_GATE_OPTION', optionId }),
      retry: () => dispatch({ type: 'RETRY_GATE' }),
      exit: onExit,
    },
  };
}
